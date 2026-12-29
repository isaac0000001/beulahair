import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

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
    const validStatus = ["pending", "confirmed", "processing", "shipped", "completed", "cancelled"];
    const validPayment = ["not_paid", "payment_arranged", "paid", "refunded"];
    if (!validStatus.includes(status) || !validPayment.includes(paymentStatus)) {
      return NextResponse.json({ error: "Invalid order or payment status." }, { status: 400 });
    }
    const sql = getDb();
    const rows = await sql`
      WITH target AS MATERIALIZED (
        SELECT id, status, payment_status FROM orders WHERE id = ${id}::uuid FOR UPDATE
      ),
      changed AS (
        UPDATE orders o
        SET status = ${status}, payment_status = ${paymentStatus}
        FROM target t
        WHERE o.id = t.id
        RETURNING o.id, o.order_number, o.status, o.payment_status
      ),
      restocked AS (
        UPDATE products p
        SET stock_quantity = p.stock_quantity + item_totals.quantity
        FROM (
          SELECT oi.product_id, SUM(oi.quantity)::integer AS quantity
          FROM order_items oi
          WHERE oi.order_id = (SELECT id FROM target)
            AND oi.product_id IS NOT NULL
          GROUP BY oi.product_id
        ) AS item_totals
        WHERE p.id = item_totals.product_id
          AND (SELECT status FROM target) <> 'cancelled'
          AND ${status} = 'cancelled'
        RETURNING p.id
      )
      SELECT changed.* FROM changed
    `;
    if (!rows.length) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    await sql`
      INSERT INTO audit_logs (actor_admin_id, action, entity_type, entity_id, details)
      VALUES (${admin.id}::uuid, 'order_status_updated', 'order', ${id}::uuid,
        jsonb_build_object('status', ${status}, 'payment_status', ${paymentStatus}))
    `;
    return NextResponse.json({ ok: true, order: rows[0] });
  } catch {
    return NextResponse.json({ error: "Unable to update order." }, { status: 500 });
  }
}
