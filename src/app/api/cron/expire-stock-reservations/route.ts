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

async function expireReservations() {
  const sql = getDb();
  const result = await sql`
    WITH expired_orders AS MATERIALIZED (
      SELECT o.id
      FROM orders o
      WHERE o.status IN ('pending', 'confirmed')
        AND o.payment_status NOT IN ('paid', 'refunded')
        AND EXISTS (
          SELECT 1 FROM stock_reservations r
          WHERE r.order_id = o.id AND r.status = 'reserved' AND r.expires_at <= NOW()
        )
      ORDER BY o.created_at
      LIMIT 500
      FOR UPDATE OF o SKIP LOCKED
    ),
    expired AS MATERIALIZED (
      SELECT r.id, r.order_id, r.product_id, r.quantity
      FROM stock_reservations r
      INNER JOIN expired_orders eo ON eo.id = r.order_id
      WHERE r.status = 'reserved' AND r.expires_at <= NOW()
      ORDER BY r.expires_at
      FOR UPDATE OF r SKIP LOCKED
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
        AND o.status IN ('pending', 'confirmed')
        AND o.payment_status NOT IN ('paid', 'refunded')
        AND NOT EXISTS (
          SELECT 1 FROM stock_reservations active
          WHERE active.order_id = o.id
            AND active.status = 'reserved'
            AND active.id NOT IN (SELECT id FROM expired)
        )
      RETURNING o.id
    ),
    audit AS (
      INSERT INTO audit_logs (action, entity_type, details)
      SELECT 'stock_reservation_expired', 'stock_reservation',
        jsonb_build_object('order_id', m.order_id, 'source', 'expiry_worker')
      FROM marked m
      RETURNING id
    )
    SELECT
      (SELECT COUNT(*)::integer FROM marked) AS expired_reservations,
      (SELECT COUNT(*)::integer FROM restored) AS products_restored,
      (SELECT COUNT(*)::integer FROM cancelled) AS orders_cancelled
  `;
  return result[0] || { expired_reservations: 0, products_restored: 0, orders_cancelled: 0 };
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json({ ok: true, ...(await expireReservations()) });
  } catch (error) {
    console.error("Stock reservation expiry failed:", error);
    return NextResponse.json({ error: "Stock reservation expiry failed." }, { status: 500 });
  }
}

// Also supports a secured Vercel Cron GET request. Configure CRON_SECRET in Vercel.
export async function GET(request: NextRequest) {
  return POST(request);
}
