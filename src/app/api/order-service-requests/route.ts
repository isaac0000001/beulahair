import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TYPES = ["return", "exchange", "replacement"] as const;
const REASONS = ["damaged", "wrong_item", "not_as_described", "quality_issue", "size_or_fit", "other"] as const;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim().toUpperCase() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const requestType = typeof body.requestType === "string" ? body.requestType : "";
    const reason = typeof body.reason === "string" ? body.reason : "";
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 2000) : "";
    const itemId = typeof body.orderItemId === "string" ? body.orderItemId : "";
    const quantity = body.quantity == null || body.quantity === "" ? null : Number(body.quantity);

    if (!/^BEU-[A-Z0-9]{8,20}$/.test(orderNumber) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        !TYPES.includes(requestType as typeof TYPES[number]) ||
        !REASONS.includes(reason as typeof REASONS[number]) ||
        (itemId && !UUID.test(itemId)) ||
        (quantity !== null && (!Number.isInteger(quantity) || quantity < 1 || quantity > 20)) ||
        (itemId && quantity === null)) {
      return NextResponse.json({ error: "Check your order number, email and request details." }, { status: 400 });
    }

    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const bucket = createHash("sha256").update("order-service:" + forwarded + ":" + email).digest("hex");
    const sql = getDb();
    const rate = await sql`
      INSERT INTO api_rate_limits (bucket_key, window_started_at, request_count, expires_at)
      VALUES (${bucket}, date_trunc('minute', NOW()), 1, NOW() + INTERVAL '2 minutes')
      ON CONFLICT (bucket_key) DO UPDATE SET
        request_count = CASE WHEN api_rate_limits.window_started_at < date_trunc('minute', NOW()) THEN 1 ELSE api_rate_limits.request_count + 1 END,
        window_started_at = CASE WHEN api_rate_limits.window_started_at < date_trunc('minute', NOW()) THEN date_trunc('minute', NOW()) ELSE api_rate_limits.window_started_at END,
        expires_at = NOW() + INTERVAL '2 minutes'
      RETURNING request_count
    `;
    if (Number(rate[0]?.request_count || 0) > 5) {
      return NextResponse.json({ error: "Too many requests. Please wait a minute and try again." }, { status: 429 });
    }

    const orders = await sql`
      SELECT id FROM orders
      WHERE order_number = ${orderNumber} AND lower(customer_email) = ${email}
      LIMIT 1
    `;
    if (!orders.length) return NextResponse.json({ error: "We could not match that order number and email address." }, { status: 404 });

    if (itemId) {
      const items = await sql`
        SELECT id, quantity FROM order_items
        WHERE id = ${itemId}::uuid AND order_id = ${orders[0].id}::uuid LIMIT 1
      `;
      if (!items.length) return NextResponse.json({ error: "That item does not belong to the supplied order." }, { status: 400 });
      if (quantity !== null && quantity > Number(items[0].quantity)) {
        return NextResponse.json({ error: "Requested quantity exceeds the quantity on the order." }, { status: 400 });
      }
    }

    const rows = await sql`
      INSERT INTO order_service_requests
        (order_id, order_item_id, customer_email, request_type, reason, requested_quantity, customer_notes)
      VALUES
        (${orders[0].id}::uuid, ${itemId || null}::uuid, ${email}, ${requestType}, ${reason}, ${quantity}, ${notes})
      RETURNING id, status, created_at
    `;
    return NextResponse.json({ ok: true, request: rows[0], message: "Your request has been submitted for administrator review." }, { status: 201 });
  } catch (error) {
    console.error("Order service request failed:", error);
    return NextResponse.json({ error: "Unable to submit your request. Please try again." }, { status: 500 });
  }
}
