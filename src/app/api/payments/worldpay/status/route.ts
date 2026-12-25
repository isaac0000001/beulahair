import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";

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

  const clientAddress = getClientAddress(request);
  const [ipLimited, emailLimited] = await Promise.all([
    isRateLimited(`worldpay:status:ip:${clientAddress}`, 30, 300),
    isRateLimited(`worldpay:status:email:${email}`, 10, 300),
  ]);
  if (ipLimited || emailLimited) {
    return NextResponse.json(
      { error: "Too many payment verification requests. Please wait before checking again." },
      { status: 429, headers: { "Retry-After": "300" } }
    );
  }

  try {
    const sql = getDb();
    const rows = await sql`
      SELECT o.id, o.payment_status, p.id AS payment_id,
        p.provider_reference, p.amount
      FROM orders o
      JOIN LATERAL (
        SELECT id, provider_reference, amount
        FROM payment_transactions
        WHERE order_id = o.id AND provider = 'worldpay'
        ORDER BY created_at DESC
        LIMIT 1
      ) p ON TRUE
      WHERE o.order_number = ${orderNumber}
        AND lower(o.customer_email) = ${email}
      LIMIT 1
    `;
    const record = rows[0];
    if (!record) {
      return NextResponse.json({ error: "We could not find a Worldpay payment for this order." }, { status: 404 });
    }
    if (record.payment_status === "paid") {
      return NextResponse.json({ status: "paid", message: "Payment confirmed." });
    }
    if (record.payment_status === "refunded") {
      return NextResponse.json({ status: "refunded", message: "This order has been refunded." });
    }
    if (typeof record.provider_reference !== "string" || !record.provider_reference) {
      return NextResponse.json({ error: "The Worldpay payment reference is missing. Please contact Beulahairs." }, { status: 409 });
    }

    const base = environment === "live"
      ? "https://access.worldpay.com"
      : "https://try.access.worldpay.com";
    const queryUrl = new URL("/paymentQueries/payments", base);
    queryUrl.searchParams.set("transactionReference", record.provider_reference);
    const response = await fetch(queryUrl, {
      headers: {
        Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`,
        Accept: "application/vnd.worldpay.payment-queries-v1.hal+json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) {
      return NextResponse.json({
        status: "pending",
        message: "Payment verification is still processing. Please check again shortly.",
      });
    }

    const result = await response.json() as {
      _embedded?: {
        payments?: Array<{
          transactionReference?: string;
          lastEvent?: string;
          value?: { amount?: number; currency?: string };
        }>;
      };
    };
    const payment = result._embedded?.payments?.find(
      item => item.transactionReference === record.provider_reference
    );
    if (!payment) {
      return NextResponse.json({
        status: "pending",
        message: "Worldpay has not returned a final payment status yet. Please check again shortly.",
      });
    }

    if (Number(payment.value?.amount) !== Math.round(Number(record.amount) * 100) ||
        payment.value?.currency !== "EUR") {
      return NextResponse.json({
        error: "Payment details need manual review. Please contact Beulahairs.",
      }, { status: 409 });
    }

    const event = String(payment.lastEvent ?? "");
    if (event === "settled") {
      const committed = await sql`
        SELECT commit_order_stock_reservation(${record.id}::uuid) AS committed
      `;
      await sql`
        UPDATE payment_transactions
        SET status = 'paid', paid_at = COALESCE(paid_at, NOW())
        WHERE id = ${record.payment_id}::uuid AND status <> 'refunded'
      `;
      await sql`
        UPDATE orders
        SET payment_status = 'paid',
            status = CASE WHEN ${Boolean(committed[0]?.committed)} THEN status ELSE 'pending' END,
            inventory_review_required = CASE
              WHEN ${Boolean(committed[0]?.committed)} THEN inventory_review_required
              ELSE TRUE
            END
        WHERE id = ${record.id}::uuid AND payment_status <> 'refunded'
      `;
      return NextResponse.json({ status: "paid", message: "Payment confirmed by Worldpay." });
    }

    if (["authorized", "authorised", "authorizationSucceeded", "settlementRequestSubmitted", "sentForSettlement"].includes(event)) {
      await sql`
        UPDATE payment_transactions SET status = 'authorised'
        WHERE id = ${record.payment_id}::uuid
          AND status NOT IN ('paid', 'refunded', 'failed', 'cancelled')
      `;
      await sql`
        UPDATE orders SET payment_status = 'payment_arranged'
        WHERE id = ${record.id}::uuid AND payment_status NOT IN ('paid', 'refunded')
      `;
      return NextResponse.json({
        status: "pending",
        message: "Worldpay has authorised the payment; final settlement confirmation is still pending.",
      });
    }

    if (["authorizationRefused", "authorizationFailed", "saleRefused", "saleFailed", "refused", "error", "expired", "cancelled", "settlementFailed"].includes(event)) {
      await sql`SELECT release_order_stock_reservation(${record.id}::uuid)`;
      await sql`
        UPDATE payment_transactions SET status = 'failed'
        WHERE id = ${record.payment_id}::uuid AND status NOT IN ('paid', 'refunded')
      `;
      await sql`
        UPDATE orders SET status = 'cancelled', payment_status = 'not_paid'
        WHERE id = ${record.id}::uuid AND payment_status NOT IN ('paid', 'refunded')
      `;
      return NextResponse.json({
        status: "failed",
        message: "Worldpay did not approve this payment. You can contact us or try again.",
      });
    }

    return NextResponse.json({
      status: "pending",
      message: "Your payment is being processed. Please check again shortly.",
    });
  } catch {
    return NextResponse.json({
      error: "We could not verify the payment right now. Please try again shortly.",
    }, { status: 503 });
  }
}
