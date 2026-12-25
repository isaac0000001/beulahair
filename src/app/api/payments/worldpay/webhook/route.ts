import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type WorldpayEvent = {
  eventId?: unknown;
  eventDetails?: {
    classification?: unknown;
    transactionReference?: unknown;
    type?: unknown;
    amount?: { value?: unknown; currencyCode?: unknown };
  };
};

function validSignature(rawBody: Buffer, header: string, secret: string, expectedKeyId: string) {
  const digest = createHmac("sha256", secret).update(rawBody).digest();
  return header.split(",").some((part) => {
    const match = part.trim().match(/^(\d+)\/SHA256\/([A-Za-z0-9_+/=-]+)$/);
    if (!match || match[1] !== expectedKeyId) return false;
    const supplied = match[2];
    const candidates = [digest.toString("hex"), digest.toString("base64"), digest.toString("base64url")];
    return candidates.some((candidate) => {
      const a = Buffer.from(candidate);
      const b = Buffer.from(supplied);
      return a.length === b.length && timingSafeEqual(a, b);
    });
  });
}

export async function POST(request: NextRequest) {
  const secret = process.env.WORLDPAY_WEBHOOK_SECRET;
  const keyId = process.env.WORLDPAY_WEBHOOK_KEY_ID;
  if (!secret || !keyId || !/^\d+$/.test(keyId)) {
    return NextResponse.json({ error: "Worldpay webhook verification is not configured." }, { status: 503 });
  }

  try {
    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(declaredLength) && declaredLength > 65536) {
      return NextResponse.json({ error: "Webhook payload is too large." }, { status: 413 });
    }
    const reader = request.body?.getReader();
    if (!reader) return NextResponse.json({ error: "Webhook payload is missing." }, { status: 400 });
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > 65536) {
          await reader.cancel();
          return NextResponse.json({ error: "Webhook payload is too large." }, { status: 413 });
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    if (totalBytes === 0) return NextResponse.json({ error: "Webhook payload is empty." }, { status: 400 });
    const rawBytes = Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)));
    const rawBody = rawBytes.toString("utf8");
    const signature = request.headers.get("Event-Signature") ?? "";
    if (!signature || !validSignature(rawBytes, signature, secret, keyId)) {
      return NextResponse.json({ error: "Invalid Worldpay event signature." }, { status: 400 });
    }

    const event = JSON.parse(rawBody) as WorldpayEvent;
    const eventId = typeof event.eventId === "string" ? event.eventId : "";
    const details = event.eventDetails;
    const transactionReference = typeof details?.transactionReference === "string" ? details.transactionReference : "";
    const eventType = typeof details?.type === "string" ? details.type : "";
    if (!/^[A-Za-z0-9_-]{8,240}$/.test(eventId) ||
        details?.classification !== "payment" ||
        !/^[A-Za-z0-9_-]{1,180}$/.test(transactionReference) ||
        !/^[A-Za-z][A-Za-z0-9]{1,60}$/.test(eventType)) {
      return NextResponse.json({ error: "Unsupported or invalid Worldpay event." }, { status: 400 });
    }

    const sql = getDb();
    const payloadHash = createHash("sha256").update(rawBytes).digest("hex");
    const inserted = await sql`
      INSERT INTO payment_webhook_events
        (provider, provider_event_id, event_type, payload_sha256, processing_status)
      VALUES ('worldpay', ${eventId}, ${eventType}, ${payloadHash}, 'received')
      ON CONFLICT (provider, provider_event_id) DO NOTHING
      RETURNING id
    `;

    let webhookEventId = inserted[0]?.id;
    if (!webhookEventId) {
      const existing = await sql`
        SELECT id, payload_sha256, processing_status
        FROM payment_webhook_events
        WHERE provider = 'worldpay' AND provider_event_id = ${eventId}
        LIMIT 1
      `;
      const prior = existing[0];
      if (!prior || prior.payload_sha256 !== payloadHash) {
        return NextResponse.json({ error: "Worldpay event identifier conflict." }, { status: 409 });
      }
      if (prior.processing_status === "processed" || prior.processing_status === "ignored") {
        return NextResponse.json({ received: true, duplicate: true });
      }
      webhookEventId = prior.id;
    }

    const payments = await sql`
      SELECT id, order_id, amount, currency, status
      FROM payment_transactions
      WHERE provider = 'worldpay' AND provider_reference = ${transactionReference}
      LIMIT 1
    `;
    const payment = payments[0];
    if (!payment) {
      await sql`
        UPDATE payment_webhook_events SET processing_status = 'ignored', processed_at = NOW()
        WHERE id = ${webhookEventId}::uuid
      `;
      return NextResponse.json({ received: true, ignored: true });
    }
    if (payment.status === "refunded") {
      await sql`
        UPDATE payment_webhook_events SET processing_status = 'ignored', processed_at = NOW()
        WHERE id = ${webhookEventId}::uuid
      `;
      return NextResponse.json({ received: true, ignored: true });
    }

    const amount = details?.amount?.value;
    const currency = details?.amount?.currencyCode;
    const isCapturedEvent = eventType === "sentForSettlement" || eventType === "settled";
    if (isCapturedEvent && (amount === undefined || amount === null || currency !== "EUR")) {
      await sql`
        UPDATE payment_webhook_events SET processing_status = 'failed'
        WHERE id = ${webhookEventId}::uuid
      `;
      return NextResponse.json({ error: "Worldpay capture event is missing its EUR amount." }, { status: 409 });
    }
    if (amount !== undefined && amount !== null &&
        (Number(amount) !== Math.round(Number(payment.amount) * 100) || currency !== payment.currency)) {
      await sql`
        UPDATE payment_webhook_events SET processing_status = 'failed'
        WHERE id = ${webhookEventId}::uuid
      `;
      return NextResponse.json({ error: "Worldpay event amount or currency mismatch." }, { status: 409 });
    }

    if (eventType === "sentForSettlement" || eventType === "settled") {
      const committed = await sql`
        SELECT commit_order_stock_reservation(${payment.order_id}::uuid) AS committed
      `;
      await sql`
        UPDATE payment_transactions
        SET status = 'paid', paid_at = COALESCE(paid_at, NOW())
        WHERE id = ${payment.id}::uuid AND status <> 'refunded'
      `;
      await sql`
        UPDATE orders
        SET payment_status = 'paid',
            status = CASE WHEN ${Boolean(committed[0]?.committed)} THEN status ELSE 'pending' END,
            inventory_review_required = CASE
              WHEN ${Boolean(committed[0]?.committed)} THEN inventory_review_required
              ELSE TRUE
            END
        WHERE id = ${payment.order_id}::uuid AND payment_status <> 'refunded'
      `;
    } else if (eventType === "authorized" || eventType === "authorised") {
      await sql`
        UPDATE payment_transactions SET status = 'authorised'
        WHERE id = ${payment.id}::uuid AND status NOT IN ('paid', 'refunded', 'failed', 'cancelled')
      `;
      await sql`
        UPDATE orders SET payment_status = 'payment_arranged'
        WHERE id = ${payment.order_id}::uuid AND payment_status NOT IN ('paid', 'refunded')
      `;
    } else if (["refused", "error", "expired", "cancelled", "settlementFailed"].includes(eventType)) {
      await sql`SELECT release_order_stock_reservation(${payment.order_id}::uuid)`;
      await sql`
        UPDATE payment_transactions SET status = 'failed'
        WHERE id = ${payment.id}::uuid AND status NOT IN ('paid', 'refunded')
      `;
      await sql`
        UPDATE orders SET status = 'cancelled', payment_status = 'not_paid'
        WHERE id = ${payment.order_id}::uuid AND payment_status NOT IN ('paid', 'refunded')
      `;
    }

    await sql`
      UPDATE payment_webhook_events SET processing_status = 'processed', processed_at = NOW()
      WHERE id = ${webhookEventId}::uuid
    `;
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Worldpay event could not be processed. Please retry." }, { status: 503 });
  }
}
