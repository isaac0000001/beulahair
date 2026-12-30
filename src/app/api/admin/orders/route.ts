import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  try {
    const sql = getDb();
    const orders = await sql`
      SELECT o.id, o.order_number, o.customer_name, o.customer_email, o.customer_phone,
             o.delivery_address, o.country, o.currency, o.subtotal, o.discount_total,
             o.total, o.discount_id, o.discount_code, o.status, o.payment_status, o.customer_notes, o.created_at,
             o.shipping_amount, o.shipping_provider, o.shipping_service, o.shipping_status,
             o.shipping_quote_id, o.delivery_postal_code, o.delivery_city,
             COALESCE(json_agg(json_build_object(
               'productName', i.product_name, 'quantity', i.quantity,
               'unitPrice', i.unit_price, 'lineTotal', i.line_total
             )) FILTER (WHERE i.id IS NOT NULL), '[]'::json) AS items
      FROM orders o LEFT JOIN order_items i ON i.order_id = o.id
      GROUP BY o.id ORDER BY o.created_at DESC LIMIT 200
    `;
    return NextResponse.json({ orders });
  } catch {
    return NextResponse.json({ error: "Unable to load orders." }, { status: 500 });
  }
}
