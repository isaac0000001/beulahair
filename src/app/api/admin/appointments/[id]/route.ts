import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getAuthorizedAdmin } from "@/lib/admin-route-authorization.mjs";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const admin = await getAuthorizedAdmin({ getCurrentAdmin });
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid appointment." }, { status: 400 });
  }
  try {
    const body = await request.json();
    const status = typeof body.status === "string" ? body.status : "";
    if (!["pending", "confirmed", "completed", "cancelled", "no_show"].includes(status)) {
      return NextResponse.json({ error: "Invalid appointment status." }, { status: 400 });
    }
    const sql = getDb();
    const rows = await sql`
      UPDATE appointments SET status = ${status}
      WHERE id = ${id}::uuid RETURNING id, status
    `;
    if (!rows.length) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    await sql`
      INSERT INTO audit_logs (actor_admin_id, action, entity_type, entity_id, details)
      VALUES (${admin.id}::uuid, 'appointment_status_updated', 'appointment', ${id}::uuid,
        jsonb_build_object('status', ${status}))
    `;
    return NextResponse.json({ ok: true, appointment: rows[0] });
  } catch {
    return NextResponse.json({ error: "Unable to update appointment." }, { status: 500 });
  }
}
