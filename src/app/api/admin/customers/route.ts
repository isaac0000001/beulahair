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
    const customers = await sql`
      SELECT
        c.id, c.full_name, c.email, c.phone, c.country, c.preferred_language,
        c.email_verified_at, c.status, c.created_at,
        COALESCE(order_stats.order_count, 0)::integer AS order_count,
        COALESCE(order_stats.pending_order_count, 0)::integer AS pending_order_count,
        COALESCE(order_stats.lifetime_value_eur, 0)::numeric AS lifetime_value_eur,
        order_stats.last_order_at,
        COALESCE(appointment_stats.appointment_count, 0)::integer AS appointment_count,
        appointment_stats.last_appointment_at,
        COALESCE(message_stats.message_count, 0)::integer AS message_count,
        COALESCE(message_stats.open_message_count, 0)::integer AS open_message_count,
        message_stats.last_message_at
      FROM customers c
      LEFT JOIN LATERAL (
        SELECT
          COUNT(*) AS order_count,
          COUNT(*) FILTER (WHERE o.status IN ('pending', 'confirmed', 'processing')) AS pending_order_count,
          COALESCE(SUM(o.total) FILTER (WHERE o.currency = 'EUR' AND o.payment_status = 'paid'), 0) AS lifetime_value_eur,
          MAX(o.created_at) AS last_order_at
        FROM orders o
        WHERE o.customer_id = c.id OR lower(o.customer_email) = lower(c.email)
      ) order_stats ON TRUE
      LEFT JOIN LATERAL (
        SELECT COUNT(*) AS appointment_count, MAX(a.appointment_at) AS last_appointment_at
        FROM appointments a
        WHERE a.customer_id = c.id OR lower(a.customer_email) = lower(c.email)
      ) appointment_stats ON TRUE
      LEFT JOIN LATERAL (
        SELECT
          COUNT(*) AS message_count,
          COUNT(*) FILTER (WHERE m.status IN ('new', 'read')) AS open_message_count,
          MAX(m.created_at) AS last_message_at
        FROM contact_messages m
        WHERE lower(m.customer_email) = lower(c.email)
      ) message_stats ON TRUE
      ORDER BY c.created_at DESC
      LIMIT 500
    `;
    return NextResponse.json({ customers });
  } catch (error) {
    console.error("Customer 360 metrics could not be loaded:", error);
    return NextResponse.json({ error: "Unable to load customer records." }, { status: 500 });
  }
}
