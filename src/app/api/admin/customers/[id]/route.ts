import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: Context) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid customer." }, { status: 400 });
  }

  try {
    const sql = getDb();
    const customers = await sql`
      SELECT id, full_name, email, phone, country, preferred_language,
             email_verified_at, status, created_at
      FROM customers WHERE id = ${id}::uuid LIMIT 1
    `;
    const customer = customers[0];
    if (!customer) return NextResponse.json({ error: "Customer not found." }, { status: 404 });

    const [summary, orders, appointments, messages] = await Promise.all([
      sql`
        SELECT COUNT(*)::integer AS order_count,
               COALESCE(SUM(total) FILTER (WHERE payment_status = 'paid' AND currency = 'EUR'), 0)::numeric(12,2) AS paid_total_eur,
               MAX(created_at) AS last_order_at
        FROM orders WHERE lower(customer_email) = lower(${customer.email})
      `,
      sql`
        SELECT o.id, o.order_number, o.currency, o.total, o.status, o.payment_status, o.created_at,
               COALESCE((SELECT json_agg(json_build_object('productName', i.product_name, 'quantity', i.quantity))
                         FROM order_items i WHERE i.order_id = o.id), '[]'::json) AS items
        FROM orders o WHERE lower(o.customer_email) = lower(${customer.email})
        ORDER BY o.created_at DESC LIMIT 50
      `,
      sql`
        SELECT id, service, appointment_at, timezone, notes, status, created_at
        FROM appointments WHERE lower(customer_email) = lower(${customer.email})
        ORDER BY appointment_at DESC LIMIT 50
      `,
      sql`
        SELECT id, topic, message, status, created_at
        FROM contact_messages WHERE lower(customer_email) = lower(${customer.email})
        ORDER BY created_at DESC LIMIT 50
      `,
    ]);
    return NextResponse.json({
      customer,
      summary: summary[0] || { order_count: 0, paid_total_eur: 0, last_order_at: null },
      orders,
      appointments,
      messages,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Customer history lookup failed:", error);
    return NextResponse.json({ error: "Unable to load customer history." }, { status: 500 });
  }
}
