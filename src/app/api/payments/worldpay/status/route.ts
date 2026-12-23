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
  if (!/^BEU-[A-F0-9]{12}$/i.test(orderNumber) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter the email address used for this order." }, { status: 400 });
  }

  try {
    const sql = getDb();
    const rows = await sql`
      SELECT o.id, o.order_number, o.total, o.currency, o.payment_status,
             p.id AS payment_id, p.provider_reference, p.amount, p.currency AS payment_currency
      FROM orders o
      JOIN LATERAL (
        SELECT id, provider_reference, amount, currency
        FROM payment_transactions
        WHERE order_id = o.id AND provider = 'worldpay'
        ORDER BY created_at DESC LIMIT 1
      ) p ON TRUE
      WHERE o.order_number = ${orderNumber} AND lower(o.customer_email) = ${email}
      LIMIT 1
    `;
    const record = rows[0];
    if (!record) {
      return NextResponse.json({ error: "We could not find a Worldpay payment for this order." }, { status: 404 });
    }
    if (record.payment_status === "paid") {
      return NextResponse.json({ status: "paid", message: "Payment confirmed." });
    }

    const base = environment === "live" ? "https://access.worldpay.com" : "https://try.access.worldpay.com";
    const queryUrl = new URL("/paymentQueries/payments", base);
    queryUrl.searchParams.set("transactionReference", String(record.provider_reference));

    const response = await fetch(queryUrl, {
      headers: {
        Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`,
        Accept: "application/vnd.worldpay.payment-queries-v1.hal+json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      return NextResponse.json({ status: "pending", message: "Payment verification is still processing. Please check again shortly." });
    }

    const result = await response.json() as {
      _embedded?: { payments?: Array<{ transactionReference?: string; lastEvent?: string; value?: { amount?: number; currency?: string } }> };
    };
    const payment = result._embedded?.payments?.find(
      (item) => item.transactionReference === record.provider_reference
    );
    if (!payment) {
      return NextResponse.json({ status: "pending", message: "Worldpay has not returned a final payment status yet. Please check again shortly." });
    }

    const amountMatches = Number(payment.value?.amount) === Math.round(Number(record.amount) * 100);
    const currencyMatches = payment.value?.currency === "EUR";
    if (!amountMatches || !currencyMatches) {
      return NextResponse.json({ error: "Payment details need manual review. Please contact Beulahairs." }, { status: 409 });
    }

    const event = String(payment.lastEvent ?? "");
    if (event === "authorizationSucceeded" || event === "settlementRequestSubmitted") {
      await sql`
        UPDATE payment_transactions
        SET status = 'authorised', paid_at = COALESCE(paid_at, NOW())
        WHERE id = ${record.payment_id}::uuid
      `;
      await sql`
        UPDATE orders SET payment_status = 'paid'
        WHERE id = ${record.id}::uuid AND payment_status <> 'refunded'
      `;
      return NextResponse.json({ status: "paid", message: "Payment confirmed by Worldpay." });
    }

    if (["authorizationRefused", "authorizationFailed", "saleRefused", "saleFailed"].includes(event)) {
      await sql`
        UPDATE payment_transactions SET status = 'failed'
        WHERE id = ${record.payment_id}::uuid
      `;
      return NextResponse.json({ status: "failed", message: "Worldpay did not approve this payment. You can contact us or try again." });
    }

    return NextResponse.json({ status: "pending", message: "Your payment is being processed. Please check again shortly." });
  } catch {
    return NextResponse.json({ error: "We could not verify the payment right now. Please try again shortly." }, { status: 503 });
  }
}
