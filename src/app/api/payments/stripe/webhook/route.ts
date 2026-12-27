import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type StripeCheckoutSession = {
  id?: unknown;
  payment_status?: unknown;
  status?: unknown;
  amount_total?: unknown;
  currency?: unknown;
  metadata?: Record<string, unknown>;
};

function verifyStripeSignature(payload: string, header: string, secret: string): boolean {
  const parts = header.split(",").map((part) => part.trim());
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
  const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  if (!timestamp || !/^\d+$/.test(timestamp) || !signatures.length) return false;
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (age > 300) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest();
  return signatures.some((signature) => {
    if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
    const supplied = Buffer.from(signature, "hex");
    return supplied.length === expected.length && timingSafeEqual(supplied, expected);
  });
}

async function markPaid(sql: ReturnType<typeof getDb>, payment: Record<string, unknown>) {
  const orderId = String(payment.order_id);
  const paymentId = String(payment.id);
  const committed = await sql`SELECT commit_order_stock_reservation(${orderId}::uuid) AS committed`;
  await sql`
    UPDATE payment_transactions
    SET status = 'paid', paid_at = COALESCE(paid_at, NOW())
    WHERE id = ${paymentId}::uuid AND status <> 'refunded'
  `;
  await sql`
    UPDATE orders
    SET payment_status = 'paid',
        status = CASE WHEN ${Boolean(committed[0]?.committed)} THEN status ELSE 'pending' END,
        inventory_review_required = CASE WHEN ${Boolean(committed[0]?.committed)} THEN inventory_review_required ELSE TRUE END
    WHERE id = ${orderId}::uuid AND payment_status <> 'refunded'
  `;
}

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) return NextResponse.json({ error: "Stripe webhook verification is not configured." }, { status: 503 });

  try {
    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(declaredLength) && declaredLength > 131072) {
      return NextResponse.json({ error: "Webhook payload is too large." }, { status: 413 });
    }
    const payload = await request.text();
    if (!payload || Buffer.byteLength(payload, "utf8") > 131072) {
      return NextResponse.json({ error: "Webhook payload is missing or too large." }, { status: 400 });
    }
    const signature = request.headers.get("stripe-signature") ?? "";
    if (!verifyStripeSignature(payload, signature, webhookSecret)) {
      return NextResponse.json({ error: "Invalid Stripe webhook signature." }, { status: 400 });
    }

    const event = JSON.parse(payload) as {
      id?: unknown; type?: unknown; data?: { object?: StripeCheckoutSession };
    };
    const eventId = typeof event.id === "string" ? event.id : "";
    const eventType = typeof event.type === "string" ? event.type : "";
    const session = event.data?.object;
    if (!/^evt_[A-Za-z0-9]+$/.test(eventId) || !eventType.startsWith("checkout.session.") ||
        !session || typeof session.id !== "string") {
      return NextResponse.json({ error: "Unsupported or invalid Stripe event." }, { status: 400 });
    }

    const metadata = session.metadata || {};
    const paymentId = typeof metadata.payment_transaction_id === "string" ? metadata.payment_transaction_id : "";
    const orderId = typeof metadata.order_id === "string" ? metadata.order_id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(paymentId) ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) {
      return NextResponse.json({ error: "Stripe payment metadata is invalid." }, { status: 400 });
    }

    const sql = getDb();
    const payloadHash = createHash("sha256").update(payload).digest("hex");
    const inserted = await sql`
      INSERT INTO payment_webhook_events
        (provider, provider_event_id, event_type, payload_sha256, processing_status)
      VALUES ('stripe', ${eventId}, ${eventType}, ${payloadHash}, 'received')
      ON CONFLICT (provider, provider_event_id) DO NOTHING
      RETURNING id
    `;
    let webhookEventId = inserted[0]?.id;
    if (!webhookEventId) {
      const existing = await sql`
        SELECT id, payload_sha256, processing_status
        FROM payment_webhook_events
        WHERE provider = 'stripe' AND provider_event_id = ${eventId}
        LIMIT 1
      `;
      const prior = existing[0];
      if (!prior || prior.payload_sha256 !== payloadHash) {
        return NextResponse.json({ error: "Stripe event identifier conflict." }, { status: 409 });
      }
      if (prior.processing_status === "processed" || prior.processing_status === "ignored") {
        return NextResponse.json({ received: true, duplicate: true });
      }
      webhookEventId = prior.id;
    }

    // Atomically claim this event so concurrent Stripe deliveries cannot
    // process the same event simultaneously. Expired leases allow recovery
    // when a worker crashes; Stripe receives a retryable response meanwhile.
    const claimed = await sql`
      UPDATE payment_webhook_events
      SET processing_status = 'processing',
          processing_started_at = NOW(),
          processing_attempts = processing_attempts + 1
      WHERE id = ${webhookEventId}::uuid
        AND (
          processing_status IN ('received', 'failed')
          OR (processing_status = 'processing' AND processing_started_at < NOW() - INTERVAL '5 minutes')
        )
      RETURNING id
    `;
    if (!claimed.length) {
      return NextResponse.json(
        { error: "Stripe event is already being processed. Please retry." },
        { status: 503, headers: { "Retry-After": "60" } }
      );
    }

    const payments = await sql`
      SELECT p.id, p.order_id, p.provider_reference, p.amount, p.currency, p.status,
        o.order_number
      FROM payment_transactions p
      JOIN orders o ON o.id = p.order_id
      WHERE p.id = ${paymentId}::uuid AND p.order_id = ${orderId}::uuid
        AND p.provider = 'stripe'
      LIMIT 1
    `;
    const payment = payments[0];
    if (!payment) {
      await sql`UPDATE payment_webhook_events SET processing_status = 'ignored', processed_at = NOW(), processing_started_at = NULL WHERE id = ${webhookEventId}::uuid`;
      return NextResponse.json({ received: true, ignored: true });
    }

    const amount = Number(session.amount_total);
    const currency = typeof session.currency === "string" ? session.currency.toUpperCase() : "";
    const orderNumber = typeof metadata.order_number === "string" ? metadata.order_number : "";
    if (!Number.isSafeInteger(amount) || amount !== Math.round(Number(payment.amount) * 100) ||
        currency !== "EUR" || orderNumber !== String(payment.order_number) || !session.id.startsWith("cs_")) {
      await sql`UPDATE payment_webhook_events SET processing_status = 'failed', processing_started_at = NULL WHERE id = ${webhookEventId}::uuid`;
      return NextResponse.json({ error: "Stripe session amount, currency, or order reference mismatch." }, { status: 409 });
    }

    await sql`
      UPDATE payment_transactions
      SET provider_reference = ${session.id}, checkout_url = COALESCE(checkout_url, NULL)
      WHERE id = ${payment.id}::uuid AND (provider_reference IS NULL OR provider_reference = ${session.id})
    `;

    if ((eventType === "checkout.session.completed" || eventType === "checkout.session.async_payment_succeeded") &&
        session.payment_status === "paid") {
      await markPaid(sql, payment);
    } else if (eventType === "checkout.session.completed" && session.payment_status !== "paid") {
      await sql`
        UPDATE payment_transactions SET status = 'authorised'
        WHERE id = ${payment.id}::uuid AND status NOT IN ('paid', 'refunded', 'failed', 'cancelled')
      `;
      await sql`
        UPDATE orders SET payment_status = 'payment_arranged'
        WHERE id = ${orderId}::uuid AND payment_status NOT IN ('paid', 'refunded')
      `;
    } else if (eventType === "checkout.session.async_payment_failed" || eventType === "checkout.session.expired") {
      await sql`SELECT release_order_stock_reservation(${orderId}::uuid)`;
      await sql`
        UPDATE payment_transactions SET status = 'failed'
        WHERE id = ${payment.id}::uuid AND status NOT IN ('paid', 'refunded')
      `;
      await sql`
        UPDATE orders SET status = 'cancelled', payment_status = 'not_paid'
        WHERE id = ${orderId}::uuid AND payment_status NOT IN ('paid', 'refunded')
      `;
    }

    await sql`UPDATE payment_webhook_events SET processing_status = 'processed', processed_at = NOW(), processing_started_at = NULL WHERE id = ${webhookEventId}::uuid`;
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Stripe event could not be processed. Please retry." }, { status: 503 });
  }
}
