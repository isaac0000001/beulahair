import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim().toUpperCase() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^BEU-[A-F0-9]{12}$/.test(orderNumber) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid order number and email address." }, { status: 400 });
    }
    const sql = getDb();
    const rows = await sql`
      SELECT o.order_number, o.customer_name, o.currency, o.total, o.status,
             o.payment_status, o.created_at, o.subtotal, o.shipping_amount,\n             o.shipping_provider, o.shipping_service, o.shipping_status,\n             o.delivery_postal_code, o.delivery_city,
             COALESCE(json_agg(json_build_object('productName', i.product_name, 'quantity', i.quantity))
               FILTER (WHERE i.id IS NOT NULL), '[]'::json) AS items
      FROM orders o LEFT JOIN order_items i ON i.order_id = o.id
      WHERE o.order_number = ${orderNumber} AND lower(o.customer_email) = ${email}
      GROUP BY o.id LIMIT 1
    `;
    if (!rows.length) return NextResponse.json({ error: "No matching order was found. Check your order number and email." }, { status: 404 });
    return NextResponse.json({ order: rows[0] });
  } catch {
    return NextResponse.json({ error: "Unable to look up this order right now." }, { status: 500 });
  }
}
