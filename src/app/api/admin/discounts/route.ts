import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getAuthorizedAdmin } from "@/lib/admin-route-authorization.mjs";
import { getDb } from "@/lib/db";
import { readBoundedJson } from "@/lib/request-body";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthorizedAdmin({ getCurrentAdmin });
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  try {
    const sql = getDb();
    const discounts = await sql`SELECT * FROM discounts ORDER BY created_at DESC LIMIT 200`;
    return NextResponse.json({ discounts });
  } catch {
    return NextResponse.json({ error: "Unable to load discounts." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await getAuthorizedAdmin({ getCurrentAdmin });
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  try {
    const parsed = await readBoundedJson(request, 8_192);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid discount request." }, { status: parsed.status });
    }
    const body = parsed.body;
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const type = body.type === "fixed" ? "fixed" : body.type === "percentage" ? "percentage" : "";
    const value = Number(body.value);
    const currency = "EUR";
    const descriptionEn = typeof body.descriptionEn === "string" ? body.descriptionEn.trim() : "";
    const descriptionEs = typeof body.descriptionEs === "string" ? body.descriptionEs.trim() : "";
    const usageLimit = body.usageLimit === null || body.usageLimit === "" || body.usageLimit === undefined ? null : Number(body.usageLimit);
    const startsAt = typeof body.startsAt === "string" && body.startsAt ? new Date(body.startsAt) : null;
    const endsAt = typeof body.endsAt === "string" && body.endsAt ? new Date(body.endsAt) : null;
    if (!/^[A-Z0-9_-]{3,40}$/.test(code) || !type || !Number.isFinite(value) || value <= 0 ||
        (type === "percentage" && value > 100) ||
        (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 1)) ||
        (startsAt && Number.isNaN(startsAt.getTime())) || (endsAt && Number.isNaN(endsAt.getTime())) ||
        (startsAt && endsAt && endsAt <= startsAt)) {
      return NextResponse.json({ error: "Please provide a valid discount code, type, value and date range." }, { status: 400 });
    }
    const sql = getDb();
    const rows = await sql`
      INSERT INTO discounts
        (code, description_en, description_es, discount_type, discount_value, currency, starts_at, ends_at, usage_limit, is_active)
      VALUES
        (${code}, ${descriptionEn}, ${descriptionEs}, ${type}, ${value}, ${currency},
         ${startsAt?.toISOString() ?? null}::timestamptz, ${endsAt?.toISOString() ?? null}::timestamptz,
         ${usageLimit}, TRUE)
      RETURNING *
    `;
    await sql`
      INSERT INTO audit_logs (actor_admin_id, action, entity_type, entity_id, details)
      VALUES (${admin.id}::uuid, 'discount_created', 'discount', ${rows[0].id}::uuid,
        jsonb_build_object('code', ${code}))
    `;
    return NextResponse.json({ ok: true, discount: rows[0] }, { status: 201 });
  } catch (error) {
    const e = error as { code?: string };
    if (e.code === "23505") return NextResponse.json({ error: "That discount code already exists." }, { status: 409 });
    return NextResponse.json({ error: "Unable to create discount." }, { status: 500 });
  }
}
