import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Stripe payment verification is not configured." }, { status: 503 });

  const orderNumber = request.nextUrl.searchParams.get("order")?.trim() ?? "";
  const email = request.nextUrl.searchParams.get("email")?.trim().toLowerCase() ?? "";
  const sessionId = request.nextUrl.searchParams.get("session_id")?.trim() ?? "";
  if (!/^BEU-[A-F0-9]{12}$/i.test(orderNumber) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      (sessionId && !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId))) {
    return NextResponse.json({ error: "Enter the email address used for this order." }, { status: 400 });
  }

  const address = getClientAddress(request);
  const [ipLimited, emailLimited] = await Promise.all([
    isRateLimited(\`stripe:status:ip:\${address}\`, 30, 300),
    isRateLimited(\`stripe:status:email:\${email}\`, 10, 300),
  ]);
  if (ipLimited || emailLimited) {
    return NextResponse.json({ error: "Too many payment verification requests. Please wait before checking again." },
      { status: 429, headers: { "Retry-After": "300" } });
  }

  try {
    const sql = getDb();
    const rows = await sql\`
      SELECT o.id, o.order_number, o.payment_status, p.id AS payment_id,
        p.provider_reference, p.amount, p.currency
      FROM orders o
      JOIN LATERAL (
        SELECT id, provider_reference, amount, currency
        FROM payment_transactions
        WHERE order_id = o.id AND provider = 'stripe'
          AND (\${sessionId || null}::text IS NULL OR provider_reference = \${sessionId || null})
        ORDER BY created_at DESC LIMIT 1
      ) p ON TRUE
      WHERE o.order_number = \${orderNumber} AND lower(o.customer_email) = \${email}
      LIMIT 1
    \`;
    const record = rows[0];
    if (!record) return NextResponse.json({ error: "We could not find a Stripe payment for this order." }, { status: 404 });
    if (record.payment_status === "paid") return NextResponse.json({ status: "paid", message: "Payment confirmed." });
    if (record.payment_status === "refunded") return NextResponse.json({ status: "refunded", message: "This order has been refunded." });
    if (typeof record.provider_reference !== "string" || !record.provider_reference) {
      return NextResponse.json({ error: "The Stripe checkout session is not ready. Please try again shortly." }, { status: 409 });
    }

    const response = await fetch(\`https://api.stripe.com/v1/checkout/sessions/\${encodeURIComponent(record.provider_reference)}\`, {
      headers: { Authorization: \`Bearer \${secret}\` },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      return NextResponse.json({ status: "pending", message: "Stripe is still processing the payment. Please check again shortly." });
    }
    const session = await response.json() as {
      id?: string; status?: string; payment_status?: string; amount_total?: number;
      currency?: string; metadata?: Record<string, string>;
    };
    if (session.id !== record.provider_reference ||
        session.metadata?.order_id !== String(record.id) ||
        session.metadata?.order_number !== String(record.order_number) ||
        Number(session.amount_total) !== Math.round(Number(record.amount) * 100) ||
        String(session.currency).toLowerCase() !== "eur") {
      return NextResponse.json({ error: "Payment details need manual review. Please contact Beulahairs." }, { status: 409 });
    }

    if (session.payment_status === "paid") {
      const committed = await sql\`SELECT commit_order_stock_reservation(\${record.id}::uuid) AS committed\`;
      await sql\`
        UPDATE payment_transactions
        SET status = 'paid', paid_at = COALESCE(paid_at, NOW())
        WHERE id = \${record.payment_id}::uuid AND status <> 'refunded'
      \`;
      await sql\`
        UPDATE orders
        SET payment_status = 'paid',
            status = CASE WHEN \${Boolean(committed[0]?.committed)} THEN status ELSE 'pending' END,
            inventory_review_required = CASE WHEN \${Boolean(committed[0]?.committed)} THEN inventory_review_required ELSE TRUE END
        WHERE id = \${record.id}::uuid AND payment_status <> 'refunded'
      \`;
      return NextResponse.json({ status: "paid", message: "Payment confirmed by Stripe." });
    }

    if (session.status === "expired") {
      await sql\`SELECT release_order_stock_reservation(\${record.id}::uuid)\`;
      await sql\`
        UPDATE payment_transactions SET status = 'cancelled'
        WHERE id = \${record.payment_id}::uuid AND status NOT IN ('paid', 'refunded')
      \`;
      await sql\`
        UPDATE orders SET status = 'cancelled', payment_status = 'not_paid'
        WHERE id = \${record.id}::uuid AND payment_status NOT IN ('paid', 'refunded')
      \`;
      return NextResponse.json({ status: "failed", message: "This payment session expired. Please place a new order." });
    }

    return NextResponse.json({
      status: "pending",
      message: "Your payment is still being processed. Please check again shortly.",
    });
  } catch {
    return NextResponse.json({ error: "We could not verify the payment right now. Please try again shortly." }, { status: 503 });
  }
}
