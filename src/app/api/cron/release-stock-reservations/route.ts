import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization") || "";
  if (!secret || !authorization.startsWith("Bearer ")) return false;
  const supplied = Buffer.from(authorization.slice(7));
  const expected = Buffer.from(secret);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const sql = getDb();
    const result = await sql`
      WITH expired AS MATERIALIZED (
        SELECT r.id, r.order_id, r.product_id, r.quantity
        FROM stock_reservations r
        WHERE r.status = 'reserved'
          AND r.expires_at <= NOW()
          AND NOT EXISTS (
            SELECT 1 FROM payment_transactions p
            WHERE p.order_id = r.order_id AND p.status IN ('authorised', 'paid')
          )
        ORDER BY r.expires_at
        LIMIT 200
        FOR UPDATE SKIP LOCKED
      ),
      restored AS (
        UPDATE products p
        SET stock_quantity = p.stock_quantity + grouped.quantity
        FROM (
          SELECT product_id, SUM(quantity)::integer AS quantity
          FROM expired GROUP BY product_id
        ) grouped
        WHERE p.id = grouped.product_id
        RETURNING p.id
      ),
      marked AS (
        UPDATE stock_reservations r
        SET status = 'expired'
        WHERE r.id IN (SELECT id FROM expired)
        RETURNING r.order_id
      ),
      cancelled AS (
        UPDATE orders o
        SET status = 'cancelled'
        WHERE o.id IN (SELECT order_id FROM marked)
          AND o.status = 'pending'
          AND o.payment_status NOT IN ('paid', 'refunded')
          AND NOT EXISTS (
            SELECT 1 FROM stock_reservations active
            WHERE active.order_id = o.id AND active.status = 'reserved'
          )
        RETURNING o.id
      )
      SELECT
        (SELECT COUNT(*)::integer FROM marked) AS expired_reservations,
        (SELECT COUNT(*)::integer FROM restored) AS products_restored,
        (SELECT COUNT(*)::integer FROM cancelled) AS orders_cancelled
    `;
    return NextResponse.json({ ok: true, ...(result[0] || {}) });
  } catch (error) {
    console.error("Stock reservation cleanup failed:", error);
    return NextResponse.json({ error: "Stock reservation cleanup failed." }, { status: 500 });
  }
}
