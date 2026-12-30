import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "completed", "cancelled"] as const;
const PAYMENT_STATUSES = ["not_paid", "payment_arranged", "paid", "refunded"] as const;

export async function PATCH(request: NextRequest, context: Context) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });

  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid order." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const status = typeof body.status === "string" ? body.status : "";
    const paymentStatus = typeof body.paymentStatus === "string" ? body.paymentStatus : "";
    if (!ORDER_STATUSES.includes(status as typeof ORDER_STATUSES[number]) ||
        !PAYMENT_STATUSES.includes(paymentStatus as typeof PAYMENT_STATUSES[number])) {
      return NextResponse.json({ error: "Invalid order or payment status." }, { status: 400 });
    }

    // Manual confirmation and refunds are financially sensitive actions.
    // Only the owner can confirm funds or record a refund.
    if ((paymentStatus === "paid" || paymentStatus === "refunded") && admin.role !== "owner") {
      return NextResponse.json({ error: "Only the owner can confirm payment or record a refund." }, { status: 403 });
    }

    const sql = getDb();
    const rows = await sql`
      WITH target AS MATERIALIZED (
        SELECT id, status, payment_status
        FROM orders
        WHERE id = ${id}::uuid
        FOR UPDATE
      ),
      changed AS (
        UPDATE orders o
        SET status = ${status}, payment_status = ${paymentStatus}
        FROM target t
        WHERE o.id = t.id
          AND (
            ${status} = t.status
            OR (${status} = 'confirmed' AND t.status = 'pending')
            OR (${status} = 'processing' AND t.status IN ('pending', 'confirmed') AND ${paymentStatus} = 'paid')
            OR (${status} = 'shipped' AND t.status = 'processing' AND ${paymentStatus} = 'paid')
            OR (${status} = 'completed' AND t.status = 'shipped' AND ${paymentStatus} = 'paid')
            OR (${status} = 'cancelled' AND t.status IN ('pending', 'confirmed')
                AND (t.payment_status NOT IN ('paid', 'refunded') OR ${paymentStatus} = 'refunded'))
          )
          AND (
            ${paymentStatus} = t.payment_status
            OR (${paymentStatus} = 'payment_arranged' AND t.payment_status = 'not_paid')
            OR (
              ${paymentStatus} = 'paid'
              AND t.payment_status IN ('not_paid', 'payment_arranged')
              AND ${admin.role} = 'owner'
              AND (
                NOT EXISTS (SELECT 1 FROM stock_reservations sr WHERE sr.order_id = o.id)
                OR EXISTS (
                  SELECT 1 FROM stock_reservations sr
                  WHERE sr.order_id = o.id AND sr.status = 'reserved' AND sr.expires_at > NOW()
                )
              )
            )
            OR (${paymentStatus} = 'refunded' AND t.payment_status = 'paid' AND ${admin.role} = 'owner')
          )
        RETURNING o.id, o.order_number, o.status, o.payment_status
      ),
      committed AS (
        UPDATE stock_reservations r
        SET status = 'committed'
        WHERE r.order_id IN (SELECT id FROM changed)
          AND (SELECT payment_status FROM changed) = 'paid'
          AND r.status = 'reserved'
        RETURNING r.id
      ),
      released AS (
        UPDATE stock_reservations r
        SET status = 'released'
        WHERE r.order_id IN (SELECT id FROM changed)
          AND (SELECT status FROM changed) = 'cancelled'
          AND r.status IN ('reserved', 'committed')
        RETURNING r.product_id, r.quantity
      ),
      restocked AS (
        UPDATE products p
        SET stock_quantity = p.stock_quantity + totals.quantity
        FROM (
          SELECT product_id, SUM(quantity)::integer AS quantity
          FROM released
          GROUP BY product_id
        ) totals
        WHERE p.id = totals.product_id
        RETURNING p.id
      ),
      audit AS (
        INSERT INTO audit_logs (actor_admin_id, action, entity_type, entity_id, details)
        SELECT ${admin.id}::uuid, 'order_status_updated', 'order', c.id,
          jsonb_build_object(
            'status', c.status,
            'payment_status', c.payment_status,
            'stock_reservations_committed', (SELECT COUNT(*) FROM committed),
            'stock_reservations_released', (SELECT COUNT(*) FROM released),
            'stock_products_restocked', (SELECT COUNT(*) FROM restocked)
          )
        FROM changed c
        RETURNING id
      )
      SELECT c.* FROM changed c
    `;

    if (!rows.length) {
      return NextResponse.json({
        error: "The requested change is not allowed for this order. Check its current status, payment status, and your permissions."
      }, { status: 409 });
    }

    return NextResponse.json({ ok: true, order: rows[0] });
  } catch (error) {
    console.error("Admin order update failed:", error);
    return NextResponse.json({ error: "Unable to update order." }, { status: 500 });
  }
}
