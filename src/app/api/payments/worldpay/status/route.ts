import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const username = process.env.WORLDPAY_API_USERNAME;
  const password = process.env.WORLDPAY_API_PASSWORD;
  const environment = process.env.WORLDPAY_ENVIRONMENT ?? "try";
  if (!username || !password || (environment !== "try" && environment !== "live")) {
    return NextResponse.json({ error: "Worldpay payment verification is not configured." }, { status: 503 });
  }
  const orderNumber = request.nextUrl.searchParams.get("order")?.trim() ?? "";
  const email = request.nextUrl.searchParams.get("email")?.trim().toLowerCase() ?? "";
  if (!/^BEU-[A-F0-9]{12}$/i.test(orderNumber) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter the email address used for this order." }, { status: 400 });
  }
  try {
    const sql = getDb();
    const rows = await sql`
      SELECT o.id, o.total, o.currency, o.payment_status, p.id AS payment_id,
        p.provider_reference, p.amount, p.payment_method
      FROM orders o
      JOIN LATERAL (
        SELECT id, provider_reference, amount, payment_method
        FROM payment_transactions WHERE order_id = o.id AND provider = 'worldpay'
        ORDER BY created_at DESC LIMIT 1
      ) p ON TRUE
      WHERE o.order_number = ${orderNumber} AND lower(o.customer_email) = ${email} LIMIT 1
    `;
    const record = rows[0];
    if (!record) return NextResponse.json({ error: "We could not find a Worldpay payment for this order." }, { status: 404 });
    if (record.payment_status === "paid") return NextResponse.json({ status: "paid", message: "Payment confirmed." });
    if (record.payment_status === "refunded") return NextResponse.json({ status: "refunded", message: "This order has been refunded." });

    const base = environment === "live" ? "https://access.worldpay.com" : "https://try.access.worldpay.com";
    if (record.payment_method === "alipay_plus") {
      const paymentId = String(record.provider_reference || "");
      if (!/^[A-Za-z0-9_-]{40,600}$/.test(paymentId)) {
        return NextResponse.json({ error: "The Alipay payment reference is invalid. Please contact Beulahairs." }, { status: 409 });
      }
      const response = await fetch(`${base}/apmPayments/${encodeURIComponent(paymentId)}`, {
        headers: { Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`, Accept: "application/json" },
        cache: "no-store", signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) return NextResponse.json({ status: "pending", message: "Alipay is still processing your payment. Please check again shortly." });
      const result = await response.json() as { paymentId?: string; lastEvent?: string; outcome?: string };
      if (result.paymentId && result.paymentId !== paymentId) return NextResponse.json({ error: "Worldpay returned a different payment reference." }, { status: 409 });
      const event = String(result.lastEvent || result.outcome || "");
      if (["sentForSettlement", "settled"].includes(event)) {
        const committed = await sql`SELECT commit_order_stock_reservation((SELECT order_id FROM payment_transactions WHERE id = ${record.payment_id}::uuid) ) AS committed`;
        await sql`UPDATE payment_transactions SET status = 'paid', paid_at = COALESCE(paid_at, NOW()) WHERE id = ${record.payment_id}::uuid`;
        await sql`UPDATE orders SET payment_status = 'paid', status = CASE WHEN ${Boolean(committed[0]?.committed)} THEN status ELSE 'pending' END, inventory_review_required = CASE WHEN ${Boolean(committed[0]?.committed)} THEN inventory_review_required ELSE TRUE END WHERE id = (SELECT order_id FROM payment_transactions WHERE id = ${record.payment_id}::uuid) AND payment_status <> 'refunded'`;
        return NextResponse.json({ status: "paid", message: "Alipay+ payment settlement confirmed by Worldpay." });
      }
      if (["authorized", "authorised"].includes(event)) {
        await sql`UPDATE payment_transactions SET status = 'authorised' WHERE id = ${record.payment_id}::uuid AND status NOT IN ('paid', 'refunded')`;
        await sql`UPDATE orders SET payment_status = 'payment_arranged' WHERE id = (SELECT order_id FROM payment_transactions WHERE id = ${record.payment_id}::uuid) AND payment_status NOT IN ('paid', 'refunded')`;
        return NextResponse.json({ status: "pending", message: "Worldpay has authorised the payment; final settlement confirmation is still pending." });
      }
      if (["refused", "refusedByIssuer", "error", "expired", "cancelled", "cancelledByCustomer"].includes(event)) {
        await sql`SELECT release_order_stock_reservation((SELECT order_id FROM payment_transactions WHERE id = ${record.payment_id}::uuid))`;
        await sql`UPDATE payment_transactions SET status = 'failed' WHERE id = ${record.payment_id}::uuid`;
        await sql`UPDATE orders SET status = 'cancelled', payment_status = 'not_paid' WHERE id = (SELECT order_id FROM payment_transactions WHERE id = ${record.payment_id}::uuid) AND payment_status NOT IN ('paid', 'refunded')`;
        return NextResponse.json({ status: "failed", message: "Alipay+ did not complete this payment. You can try again." });
      }
      return NextResponse.json({ status: "pending", message: "Alipay+ is processing your payment. Please check again shortly." });
    }

    const queryUrl = new URL("/paymentQueries/payments", base);
    queryUrl.searchParams.set("transactionReference", String(record.provider_reference));
    const response = await fetch(queryUrl, {
      headers: { Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`,
        Accept: "application/vnd.worldpay.payment-queries-v1.hal+json" },
      cache: "no-store", signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return NextResponse.json({ status: "pending", message: "Payment verification is still processing. Please check again shortly." });
    const result = await response.json() as { _embedded?: { payments?: Array<{ transactionReference?: string; lastEvent?: string; value?: { amount?: number; currency?: string } }> } };
    const payment = result._embedded?.payments?.find(item => item.transactionReference === record.provider_reference);
    if (!payment) return NextResponse.json({ status: "pending", message: "Worldpay has not returned a final payment status yet. Please check again shortly." });
    if (Number(payment.value?.amount) !== Math.round(Number(record.amount) * 100) || payment.value?.currency !== "EUR") {
      return NextResponse.json({ error: "Payment details need manual review. Please contact Beulahairs." }, { status: 409 });
    }
    const event = String(payment.lastEvent ?? "");
    if (event === "settled") {
      const committed = await sql`SELECT commit_order_stock_reservation((SELECT order_id FROM payment_transactions WHERE id = ${record.payment_id}::uuid) ) AS committed`;
      await sql`UPDATE payment_transactions SET status = 'paid', paid_at = COALESCE(paid_at, NOW()) WHERE id = ${record.payment_id}::uuid`;
      await sql`UPDATE orders SET payment_status = 'paid', status = CASE WHEN ${Boolean(committed[0]?.committed)} THEN status ELSE 'pending' END, inventory_review_required = CASE WHEN ${Boolean(committed[0]?.committed)} THEN inventory_review_required ELSE TRUE END WHERE id = (SELECT order_id FROM payment_transactions WHERE id = ${record.payment_id}::uuid) AND payment_status <> 'refunded'`;
      return NextResponse.json({ status: "paid", message: "Payment confirmed by Worldpay." });
    }
    if (["authorized", "authorised", "authorizationSucceeded", "settlementRequestSubmitted", "sentForSettlement"].includes(event)) {
      await sql`UPDATE payment_transactions SET status = 'authorised' WHERE id = ${record.payment_id}::uuid`;
      await sql`UPDATE orders SET payment_status = 'payment_arranged' WHERE id = (SELECT order_id FROM payment_transactions WHERE id = ${record.payment_id}::uuid) AND payment_status NOT IN ('paid', 'refunded')`;
      return NextResponse.json({ status: "pending", message: "Worldpay has authorised the payment; final settlement confirmation is still pending." });
    }
    if (["authorizationRefused", "authorizationFailed", "saleRefused", "saleFailed", "refused", "error", "expired", "cancelled", "settlementFailed"].includes(event)) {
      await sql`SELECT release_order_stock_reservation((SELECT order_id FROM payment_transactions WHERE id = ${record.payment_id}::uuid))`;
      await sql`UPDATE payment_transactions SET status = 'failed' WHERE id = ${record.payment_id}::uuid`;
      await sql`UPDATE orders SET status = 'cancelled', payment_status = 'not_paid' WHERE id = (SELECT order_id FROM payment_transactions WHERE id = ${record.payment_id}::uuid) AND payment_status NOT IN ('paid', 'refunded')`;
      return NextResponse.json({ status: "failed", message: "Worldpay did not approve this payment. You can contact us or try again." });
    }
    return NextResponse.json({ status: "pending", message: "Your payment is being processed. Please check again shortly." });
  } catch {
    return NextResponse.json({ error: "We could not verify the payment right now. Please try again shortly." }, { status: 503 });
  }
}
