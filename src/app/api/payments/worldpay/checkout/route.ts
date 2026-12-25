import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HPP_CONTENT_TYPE = "application/vnd.worldpay.payment_pages-v1.hal+json";

function getWorldpayConfig() {
  const username = process.env.WORLDPAY_API_USERNAME;
  const password = process.env.WORLDPAY_API_PASSWORD;
  const entity = process.env.WORLDPAY_ENTITY;
  const environment = process.env.WORLDPAY_ENVIRONMENT ?? "try";
  if (!username || !password || !entity) return null;
  if (environment !== "try" && environment !== "live") return null;
  return {
    username, password, entity,
    endpoint: environment === "live"
      ? "https://access.worldpay.com/payment_pages"
      : "https://try.access.worldpay.com/payment_pages",
  };
}

export async function POST(request: NextRequest) {
  const config = getWorldpayConfig();
  if (!config) {
    return NextResponse.json(
      { error: "Online card payment is not activated yet. Your order has not been charged." },
      { status: 503 }
    );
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
      isRateLimited(`worldpay:checkout:ip:${clientAddress}`, 20, 900),
      isRateLimited(`worldpay:checkout:email:${email}`, 10, 900),
    ]);
    if (ipLimited || emailLimited) {
      return NextResponse.json(
        { error: "Too many payment attempts. Please wait before trying again." },
        { status: 429, headers: { "Retry-After": "900" } }
      );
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
    if (order.currency !== "EUR" || Number(order.total) <= 0 ||
        order.payment_status === "paid" || order.payment_status === "refunded" ||
        order.status === "cancelled") {
      return NextResponse.json({ error: "This order is not available for online payment." }, { status: 409 });
    }

    const reservationRows = await sql`
      SELECT status, expires_at > NOW() AS active
      FROM order_stock_reservations
      WHERE order_id = ${order.id}::uuid
      LIMIT 1
    `;
    const reservation = reservationRows[0];
    if (!reservation || reservation.status !== "reserved" || !reservation.active) {
      await sql`SELECT release_order_stock_reservation(${order.id}::uuid)`;
      await sql`
        UPDATE orders SET status = 'cancelled', payment_status = 'not_paid'
        WHERE id = ${order.id}::uuid AND payment_status NOT IN ('paid', 'refunded')
      `;
      return NextResponse.json(
        { error: "Your stock reservation has expired. Please place a new order so we can confirm availability." },
        { status: 409 }
      );
    }

    const existing = await sql`
      SELECT checkout_url FROM payment_transactions
      WHERE order_id = ${order.id}::uuid AND provider = 'worldpay'
        AND payment_method = 'card' AND status IN ('created', 'pending') AND checkout_url IS NOT NULL
      ORDER BY created_at DESC LIMIT 1
    `;
    if (existing[0]?.checkout_url) {
      return NextResponse.json({ ok: true, redirectUrl: existing[0].checkout_url });
    }

    const transactionReference = `BEU-${String(order.order_number).replace(/[^A-Z0-9-]/gi, "")}-${randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const idempotencyKey = randomUUID();
    const amountMinor = Math.round(Number(order.total) * 100);
    if (!Number.isSafeInteger(amountMinor) || amountMinor < 1) {
      return NextResponse.json({ error: "Invalid order total." }, { status: 400 });
    }

    await sql`
      INSERT INTO payment_transactions
        (order_id, provider, provider_reference, idempotency_key, amount, currency, status)
      VALUES
        (${order.id}::uuid, 'worldpay', ${transactionReference}, ${idempotencyKey},
         ${Number(order.total)}, 'EUR', 'created')
    `;

    const origin = new URL(request.url).origin;
    const payload = {
      transactionReference,
      merchant: { entity: config.entity },
      narrative: { line1: "BEULAHAIRS" },
      value: { currency: "EUR", amount: amountMinor },
      description: `Beulahairs order ${order.order_number}`,
      resultURLs: {
        successURL: `${origin}/checkout/result?status=success&order=${encodeURIComponent(order.order_number)}`,
        pendingURL: `${origin}/checkout/result?status=pending&order=${encodeURIComponent(order.order_number)}`,
        failureURL: `${origin}/checkout/result?status=failure&order=${encodeURIComponent(order.order_number)}`,
        errorURL: `${origin}/checkout/result?status=error&order=${encodeURIComponent(order.order_number)}`,
        cancelURL: `${origin}/checkout/result?status=cancelled&order=${encodeURIComponent(order.order_number)}`,
        expiryURL: `${origin}/checkout/result?status=expired&order=${encodeURIComponent(order.order_number)}`,
      },
      locale: "es",
      expiry: "1800",
      riskData: { account: { type: "guestUser", email: order.customer_email } },
    };

    const response = await fetch(config.endpoint, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${config.username}:${config.password}`).toString("base64")}`,
        "Content-Type": HPP_CONTENT_TYPE,
        Accept: HPP_CONTENT_TYPE,
        "WP-CorrelationId": randomUUID(),
      },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json().catch(() => null) as { url?: unknown } | null;
    const redirectUrl = typeof result?.url === "string" ? result.url : "";
    let parsed: URL | null = null;
    try { parsed = new URL(redirectUrl); } catch { parsed = null; }

    if (!response.ok || !parsed || parsed.protocol !== "https:" ||
        !(parsed.hostname === "worldpay.com" || parsed.hostname.endsWith(".worldpay.com"))) {
      await sql`
        UPDATE payment_transactions
        SET status = 'failed', failure_code = ${String(response.status)},
            failure_message = 'Worldpay did not return a valid hosted payment URL'
        WHERE idempotency_key = ${idempotencyKey}
      `;
      return NextResponse.json({ error: "Worldpay could not start the payment. Please try again or contact Beulahairs." }, { status: 502 });
    }

    await sql`
      UPDATE payment_transactions
      SET status = 'pending', checkout_url = ${redirectUrl}
      WHERE idempotency_key = ${idempotencyKey}
    `;
    return NextResponse.json({ ok: true, redirectUrl });
  } catch {
    return NextResponse.json(
      { error: "We could not start the Worldpay payment. Your order has not been marked as paid." },
      { status: 500 }
    );
  }
}
