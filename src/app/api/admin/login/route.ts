import { NextRequest, NextResponse } from "next/server";
import { verifyPassword } from "@/lib/auth";
import { createAdminSession } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";
import { readBoundedJson } from "@/lib/request-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const parsed = await readBoundedJson(request, 8_192);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid sign-in request." }, { status: parsed.status });
    }
    const body = parsed.body;

    const address = getClientAddress(request);
    if (await isRateLimited(`admin-login:ip:${address}`, 20, 15 * 60)) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait 15 minutes and try again." },
        { status: 429, headers: { "Retry-After": "900" } }
      );
    }

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (await isRateLimited(`admin-login:email:${email || "missing"}`, 8, 15 * 60)) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait 15 minutes and try again." },
        { status: 429, headers: { "Retry-After": "900" } }
      );
    }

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
