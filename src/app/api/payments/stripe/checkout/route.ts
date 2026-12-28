import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type StripeSession = {
  id?: string;
  url?: string | null;
  status?: string;
  payment_status?: string;
  expires_at?: number;
};

async function stripeRequest(path: string, secret: string, init?: RequestInit) {
  return fetch(`https://api.stripe.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secret}`,
      ...(init?.headers || {}),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
}

export async function POST(request: NextRequest) {
  if (process.env.PAYMENTS_ENABLED !== "true") {
    return NextResponse.json({ error: "Online payments are temporarily disabled. No payment has been taken." }, { status: 503 });
  }

  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret || !/^sk_(test|live)_/.test(secret)) {
    return NextResponse.json({ error: "Stripe checkout is not configured. Your order has not been charged." }, { status: 503 });
  }

  try {
    const body = await request.json();
    const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^BEU-[A-F0-9]{12}$/i.test(orderNumber) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json({ error: "Invalid order details." }, { status: 400 });
    }

    const clientAddress = getClientAddress(request);
    const [ipLimited, emailLimited] = await Promise.all([
      isRateLimited(`stripe:checkout:ip:${clientAddress}`, 20, 900),
      isRateLimited(`stripe:checkout:email:${email}`, 10, 900),
    ]);
    if (ipLimited || emailLimited) {
      return NextResponse.json({ error: "Too many payment attempts. Please wait before trying again." },
        { status: 429, headers: { "Retry-After": "900" } });
    }

    const sql = getDb();
    const orders = await sql`
      SELECT id, order_number, customer_email, total, currency, payment_status, status
      FROM orders
      WHERE order_number = ${orderNumber} AND lower(customer_email) = ${email}
      LIMIT 1
    `;
    const order = orders[0];
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (order.currency !== "EUR" || !Number.isFinite(Number(order.total)) || Number(order.total) <= 0 ||
        order.payment_status === "paid" || order.payment_status === "refunded" || order.status === "cancelled") {
      return NextResponse.json({ error: "This order is not available for online payment." }, { status: 409 });
    }

    const reservations = await sql`
      SELECT status, expires_at > NOW() AS active
      FROM order_stock_reservations
      WHERE order_id = ${order.id}::uuid
      LIMIT 1
    `;
    const reservation = reservations[0];
    if (!reservation || reservation.status !== "reserved" || !reservation.active) {
      await sql`SELECT release_order_stock_reservation(${order.id}::uuid)`;
      await sql`
        UPDATE orders SET status = 'cancelled', payment_status = 'not_paid'
        WHERE id = ${order.id}::uuid AND payment_status NOT IN ('paid', 'refunded')
      `;
      return NextResponse.json({ error: "Your stock reservation has expired. Please place a new order so we can confirm availability." }, { status: 409 });
    }

    const existing = await sql`
      SELECT id, provider_reference, checkout_url
      FROM payment_transactions
      WHERE order_id = ${order.id}::uuid AND provider = 'stripe'
        AND status IN ('created', 'pending') AND provider_reference IS NOT NULL
      ORDER BY created_at DESC LIMIT 1
    `;
    if (existing[0]?.provider_reference) {
      const priorResponse = await stripeRequest(
        `/checkout/sessions/${encodeURIComponent(String(existing[0].provider_reference))}`, secret
      );
      if (priorResponse.ok) {
        const prior = await priorResponse.json() as StripeSession;
        if (prior.status === "open" && Number(prior.expires_at) > Math.floor(Date.now() / 1000) &&
            typeof prior.url === "string" && prior.url.startsWith("https://checkout.stripe.com/")) {
          return NextResponse.json({ ok: true, redirectUrl: prior.url });
        }
        if (prior.status === "complete") {
          const origin = new URL(request.url).origin;
          return NextResponse.json({
            ok: true,
            redirectUrl: `${origin}/checkout/result?order=${encodeURIComponent(order.order_number)}`,
          });
        }
      }
      await sql`
        UPDATE payment_transactions SET status = 'cancelled'
        WHERE id = ${existing[0].id}::uuid AND status IN ('created', 'pending')
      `;
    }

    const amountMinor = Math.round(Number(order.total) * 100);
    if (!Number.isSafeInteger(amountMinor) || amountMinor < 1) {
      return NextResponse.json({ error: "Invalid order total." }, { status: 400 });
    }

    const transactionIdempotencyKey = randomUUID();
    const paymentRows = await sql`
      INSERT INTO payment_transactions
        (order_id, provider, provider_reference, idempotency_key, amount, currency, status)
      VALUES
        (${order.id}::uuid, 'stripe', NULL, ${transactionIdempotencyKey}, ${Number(order.total)}, 'EUR', 'created')
      RETURNING id
    `;
    const paymentId = String(paymentRows[0]?.id || "");
    if (!paymentId) throw new Error("Payment transaction could not be created.");

    const origin = new URL(request.url).origin;
    const expiresAt = Math.floor(Date.now() / 1000) + 40 * 60;
    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set("success_url", `${origin}/checkout/result?order=${encodeURIComponent(order.order_number)}&session_id={CHECKOUT_SESSION_ID}`);
    params.set("cancel_url", `${origin}/checkout/result?order=${encodeURIComponent(order.order_number)}&cancelled=1`);
    params.set("customer_email", email);
    params.set("client_reference_id", String(order.id));
    params.set("locale", "auto");
    params.set("expires_at", String(expiresAt));
    params.set("line_items[0][price_data][currency]", "eur");
    params.set("line_items[0][price_data][unit_amount]", String(amountMinor));
    params.set("line_items[0][price_data][product_data][name]", `Beulahairs order ${order.order_number}`);
    params.set("line_items[0][quantity]", "1");
    params.set("metadata[order_id]", String(order.id));
    params.set("metadata[order_number]", String(order.order_number));
    params.set("metadata[payment_transaction_id]", paymentId);
    params.set("metadata[customer_email]", email);

    // Do not pass payment_method_types: Stripe's dynamic payment methods select
    // the eligible methods configured for this Spanish business, including PayPal
    // once PayPal has been activated in the Stripe Dashboard.
    const response = await stripeRequest("/checkout/sessions", secret, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": transactionIdempotencyKey,
      },
      body: params.toString(),
    });
    const session = await response.json() as StripeSession & { error?: { message?: string } };
    const checkoutUrl = typeof session.url === "string" ? session.url : "";
    let safeUrl: URL | null = null;
    try { safeUrl = new URL(checkoutUrl); } catch { safeUrl = null; }

    if (!response.ok || !session.id || !safeUrl || safeUrl.protocol !== "https:" ||
        safeUrl.hostname !== "checkout.stripe.com") {
      await sql`
        UPDATE payment_transactions
        SET status = 'failed', failure_code = ${String(response.status)},
            failure_message = 'Stripe did not return a valid hosted checkout session'
        WHERE id = ${paymentId}::uuid
      `;
      return NextResponse.json({ error: "Stripe could not start the payment. Please try again or contact Beulahairs." }, { status: 502 });
    }

    await sql`
      UPDATE payment_transactions
      SET provider_reference = ${session.id}, status = 'pending', checkout_url = ${checkoutUrl}
      WHERE id = ${paymentId}::uuid
    `;
    return NextResponse.json({ ok: true, redirectUrl: checkoutUrl });
  } catch {
    return NextResponse.json({ error: "We could not start the Stripe payment. Your order has not been marked as paid." }, { status: 500 });
  }
}
