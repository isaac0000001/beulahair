import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const username = process.env.WORLDPAY_API_USERNAME;
  const password = process.env.WORLDPAY_API_PASSWORD;
  const entity = process.env.WORLDPAY_ENTITY;
  const environment = process.env.WORLDPAY_ENVIRONMENT ?? "try";
  if (!username || !password || !entity || !["try", "live"].includes(environment)) {
    return NextResponse.json({ error: "Alipay is not activated in Worldpay yet. Your order has not been charged." }, { status: 503 });
  }
  try {
    const body = await request.json();
    const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^BEU-[A-F0-9]{12}$/i.test(orderNumber) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json({ error: "Invalid order details." }, { status: 400 });
    }
    const sql = getDb();
    const rows = await sql`
      SELECT id, order_number, customer_name, customer_email, total, currency, payment_status, status
      FROM orders WHERE order_number = ${orderNumber} AND lower(customer_email) = ${email}
        AND EXISTS (
          SELECT 1 FROM stock_reservations sr
          WHERE sr.order_id = orders.id AND sr.status = 'reserved' AND sr.expires_at > NOW()
        )
      LIMIT 1
    `;
    const order = rows[0];
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    const renewedReservations = await sql`
      UPDATE stock_reservations
      SET expires_at = NOW() + INTERVAL '75 minutes'
      WHERE order_id = ${order.id}::uuid
        AND status = 'reserved'
        AND expires_at > NOW()
      RETURNING id
    `;
    const itemCounts = await sql`
      SELECT COUNT(*)::integer AS count FROM order_items WHERE order_id = ${order.id}::uuid
    `;
    if (!renewedReservations.length || renewedReservations.length !== Number(itemCounts[0]?.count || 0)) {
      return NextResponse.json({ error: "The stock hold for this order has expired. Please create a new order from your cart." }, { status: 409 });
    }
    if (order.currency !== "EUR" || Number(order.total) <= 0 || order.payment_status === "paid" ||
        order.payment_status === "refunded" || order.status === "cancelled") {
      return NextResponse.json({ error: "This order is not available for Alipay payment." }, { status: 409 });
    }
    const existing = await sql`
      SELECT checkout_url FROM payment_transactions
      WHERE order_id = ${order.id}::uuid AND provider = 'worldpay' AND payment_method = 'alipay_plus'
        AND status IN ('created', 'pending') AND checkout_url IS NOT NULL
      ORDER BY created_at DESC LIMIT 1
    `;
    if (existing[0]?.checkout_url) return NextResponse.json({ ok: true, redirectUrl: existing[0].checkout_url });

    const transactionReference = `BEU-${String(order.order_number).replace(/[^A-Z0-9-]/gi, "")}-${randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const idempotencyKey = randomUUID();
    const amountMinor = Math.round(Number(order.total) * 100);
    if (!Number.isSafeInteger(amountMinor) || amountMinor < 1) return NextResponse.json({ error: "Invalid order total." }, { status: 400 });

    const origin = process.env.NEXT_PUBLIC_SITE_URL || "https://beulahair.com";
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.protocol !== "https:" || parsedOrigin.hostname !== "beulahair.com") {
      return NextResponse.json({ error: "The store payment return address is not configured safely." }, { status: 500 });
    }
    const nameParts = String(order.customer_name || "").trim().split(/\s+/);
    const firstName = (nameParts.shift() || "Customer").slice(0, 22);
    const lastName = (nameParts.join(" ") || "Beulahairs").slice(0, 22);
    const ua = request.headers.get("user-agent") || "";
    const device = /mobile|android|iphone|ipad/i.test(ua) ? "mobile" : "desktop";
    const operatingSystem = /android/i.test(ua) ? "android" : /iphone|ipad|ios/i.test(ua) ? "ios" :
      /windows/i.test(ua) ? "windows" : /mac/i.test(ua) ? "macos" : "other";

    await sql`
      INSERT INTO payment_transactions
        (order_id, provider, provider_reference, idempotency_key, amount, currency, status, payment_method)
      VALUES (${order.id}::uuid, 'worldpay', ${transactionReference}, ${idempotencyKey},
        ${Number(order.total)}, 'EUR', 'created', 'alipay_plus')
    `;

    const response = await fetch(environment === "live" ? "https://access.worldpay.com/apmPayments" : "https://try.access.worldpay.com/apmPayments", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`,
        "Content-Type": "application/json", Accept: "application/json", "WP-CorrelationId": randomUUID(),
      },
      body: JSON.stringify({
        transactionReference, orderReference: String(order.order_number), merchant: { entity },
        instruction: {
          method: "alipay_uni",
          value: { amount: amountMinor, currency: "EUR" },
          narrative: { line1: "BEULAHAIRS" },
          paymentInstrument: { type: "direct", country: "ES" },
          resultUrls: {
            pending: `${origin}/checkout/result?status=pending&order=${encodeURIComponent(order.order_number)}`,
            failure: `${origin}/checkout/result?status=failure&order=${encodeURIComponent(order.order_number)}`,
            success: `${origin}/checkout/result?status=success&order=${encodeURIComponent(order.order_number)}`,
            cancel: `${origin}/checkout/result?status=cancelled&order=${encodeURIComponent(order.order_number)}`,
          },
          deviceData: { device, operatingSystem },
          customer: { firstName, lastName, email: order.customer_email },
        },
      }),
      cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    const result = await response.json().catch(() => null) as { paymentId?: unknown; redirect?: unknown } | null;
    const paymentId = typeof result?.paymentId === "string" ? result.paymentId : "";
    const redirectUrl = typeof result?.redirect === "string" ? result.redirect : "";
    let redirect: URL | null = null;
    try { redirect = new URL(redirectUrl); } catch { redirect = null; }
    if (!response.ok || !paymentId || !redirect || redirect.protocol !== "https:" ||
        !(redirect.hostname === "worldpay.com" || redirect.hostname.endsWith(".worldpay.com"))) {
      await sql`UPDATE payment_transactions SET status = 'failed', failure_code = ${String(response.status)},
        failure_message = 'Worldpay did not return a valid Alipay redirect' WHERE idempotency_key = ${idempotencyKey}`;
      return NextResponse.json({ error: "Worldpay could not start Alipay. Please try again or choose card payment." }, { status: 502 });
    }
    await sql`UPDATE payment_transactions SET provider_reference = ${paymentId},
      checkout_url = ${redirectUrl}, status = 'pending' WHERE idempotency_key = ${idempotencyKey}`;
    return NextResponse.json({ ok: true, redirectUrl });
  } catch (error) {
    console.error("Alipay checkout could not be started:", error);
    return NextResponse.json({ error: "We could not start Alipay payment. Your order has not been marked as paid." }, { status: 500 });
  }
}
