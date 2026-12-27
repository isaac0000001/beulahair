import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { hashPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { readBoundedJson } from "@/lib/request-body";
import { canManageAdministrators } from "@/lib/admin-auth-policy.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireOwner() {
  const current = await getCurrentAdmin();
  if (!current || !canManageAdministrators(current.role)) return null;
  return current;
}

export async function GET() {
  try {
    const owner = await requireOwner();
    if (!owner) return NextResponse.json({ error: "Owner access is required." }, { status: 403 });
    const sql = getDb();
    const administrators = await sql`
      SELECT id, full_name, email, role, status, created_at, last_login_at
      FROM admin_users ORDER BY created_at ASC
    `;
    return NextResponse.json({ administrators });
  } catch {
    return NextResponse.json({ error: "Could not load administrator accounts." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const owner = await requireOwner();
    if (!owner) return NextResponse.json({ error: "Owner access is required." }, { status: 403 });

    const parsed = await readBoundedJson(request, 8_192);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid administrator details." }, { status: parsed.status });
    }
    const body = parsed.body;
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (fullName.length < 2 || fullName.length > 160 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        password.length < 14 || password.length > 128) {
      return NextResponse.json({ error: "Enter a valid name and email, and a password of at least 14 characters." }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const sql = getDb();
    const rows = await sql`
      INSERT INTO admin_users (full_name, email, password_hash, role, status)
      VALUES (${fullName}, ${email}, ${passwordHash}, 'admin', 'active')
      RETURNING id, full_name, email, role, status, created_at, last_login_at
    `;
    return NextResponse.json({ ok: true, administrator: rows[0] }, { status: 201 });
  } catch (error) {
    const e = error as { code?: string };
    if (e.code === "23505") return NextResponse.json({ error: "An administrator with that email already exists." }, { status: 409 });
    return NextResponse.json({ error: "Could not create the administrator account." }, { status: 500 });
  }
}
