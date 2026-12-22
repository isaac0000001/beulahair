import { NextRequest, NextResponse } from "next/server";
import { verifyPassword } from "@/lib/auth";
import { createAdminSession } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password || email.length > 254 || password.length > 128) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    const sql = getDb();
    const rows = await sql`
      SELECT id, full_name, email, password_hash, role
      FROM admin_users WHERE email = ${email} AND status = 'active' LIMIT 1
    `;
    const admin = rows[0];
    if (!admin || !(await verifyPassword(password, String(admin.password_hash)))) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    await createAdminSession(String(admin.id));
    await sql`UPDATE admin_users SET last_login_at = NOW() WHERE id = ${admin.id}::uuid`;
    return NextResponse.json({ ok: true, admin: { id: admin.id, fullName: admin.full_name, email: admin.email, role: admin.role } });
  } catch {
    return NextResponse.json({ error: "Admin sign in is temporarily unavailable." }, { status: 500 });
  }
}
