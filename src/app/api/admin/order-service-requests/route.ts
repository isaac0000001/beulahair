import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATUSES = ["submitted", "under_review", "awaiting_customer", "approved", "rejected", "received", "processing", "completed", "cancelled"] as const;
const RESOLUTIONS = ["refund", "exchange", "replacement", "store_credit", "no_refund"] as const;

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  try {
    const sql = getDb();
    const requests = await sql`
      SELECT r.id, r.order_id, r.order_item_id, r.customer_email, r.request_type, r.reason,
             r.requested_quantity, r.customer_notes, r.status, r.resolution, r.admin_notes,
             r.reviewed_at, r.completed_at, r.created_at, r.updated_at,
             o.order_number, o.customer_name, o.currency, o.total, o.status AS order_status,
             i.product_name, i.quantity AS ordered_quantity
      FROM order_service_requests r
      INNER JOIN orders o ON o.id = r.order_id
      LEFT JOIN order_items i ON i.id = r.order_item_id
      ORDER BY CASE WHEN r.status IN ('submitted', 'under_review', 'awaiting_customer') THEN 0 ELSE 1 END,
               r.created_at DESC
      LIMIT 300
    `;
    return NextResponse.json({ requests });
  } catch (error) {
    console.error("Order service requests could not be loaded:", error);
    return NextResponse.json({ error: "Unable to load returns and exchange requests." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  try {
    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    const status = typeof body.status === "string" ? body.status : "";
    const resolution = body.resolution == null || body.resolution === "" ? null : String(body.resolution);
    const adminNotes = typeof body.adminNotes === "string" ? body.adminNotes.trim().slice(0, 3000) : "";
    if (!UUID.test(id) || !STATUSES.includes(status as typeof STATUSES[number]) ||
        (resolution !== null && !RESOLUTIONS.includes(resolution as typeof RESOLUTIONS[number])) ||
        (status === "approved" && !resolution)) {
      return NextResponse.json({ error: "Choose a valid status and, when approving, a resolution." }, { status: 400 });
    }

    const sql = getDb();
    const rows = await sql`
      WITH target AS MATERIALIZED (
        SELECT id, status FROM order_service_requests WHERE id = ${id}::uuid FOR UPDATE
      ),
      changed AS (
        UPDATE order_service_requests r
        SET status = ${status},
            resolution = COALESCE(${resolution}, r.resolution),
            admin_notes = ${adminNotes},
            reviewed_by = ${admin.id}::uuid,
            reviewed_at = CASE WHEN ${status} IN ('under_review', 'awaiting_customer', 'approved', 'rejected', 'received', 'processing', 'completed') THEN COALESCE(r.reviewed_at, NOW()) ELSE r.reviewed_at END,
            completed_at = CASE WHEN ${status} = 'completed' THEN COALESCE(r.completed_at, NOW()) ELSE r.completed_at END,
            updated_at = NOW()
        FROM target t
        WHERE r.id = t.id
          AND (
            ${status} = t.status
            OR (t.status = 'submitted' AND ${status} IN ('under_review', 'cancelled'))
            OR (t.status = 'under_review' AND ${status} IN ('awaiting_customer', 'approved', 'rejected', 'cancelled'))
            OR (t.status = 'awaiting_customer' AND ${status} IN ('under_review', 'approved', 'rejected', 'cancelled'))
            OR (t.status = 'approved' AND ${status} IN ('received', 'processing', 'completed', 'cancelled'))
            OR (t.status = 'received' AND ${status} IN ('processing', 'completed'))
            OR (t.status = 'processing' AND ${status} = 'completed')
          )
        RETURNING r.id, r.order_id, r.status, r.resolution
      ),
      audit AS (
        INSERT INTO audit_logs (actor_admin_id, action, entity_type, entity_id, details)
        SELECT ${admin.id}::uuid, 'order_service_request_updated', 'order_service_request', c.id,
          jsonb_build_object('status', c.status, 'resolution', c.resolution, 'admin_notes_updated', TRUE)
        FROM changed c
        RETURNING id
      )
      SELECT * FROM changed
    `;
    if (!rows.length) return NextResponse.json({ error: "Request not found or that status transition is not allowed." }, { status: 409 });
    return NextResponse.json({ ok: true, request: rows[0] });
  } catch (error) {
    console.error("Order service request update failed:", error);
    return NextResponse.json({ error: "Unable to update this request." }, { status: 500 });
  }
}
