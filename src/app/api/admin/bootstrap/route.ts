import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const address = getClientAddress(request);
    if (await isRateLimited(`admin-bootstrap:ip:${address}`, 5, 60 * 60)) {
      return NextResponse.json({ error: "Too many bootstrap attempts. Please try again later." }, { status: 429, headers: { "Retry-After": "3600" } });
    }
  } catch {
    return NextResponse.json({ error: "Administrator setup is temporarily unavailable." }, { status: 503 });
  }

  const configuredSecret = process.env.ADMIN_BOOTSTRAP_SECRET;
  if (!configuredSecret || configuredSecret.length < 32) {
    return NextResponse.json({ error: "Admin bootstrap is not configured." }, { status: 503 });
  }
  if (request.headers.get("x-admin-bootstrap-secret") !== configuredSecret) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }

  try {
    const sql = getDb();
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_single_owner ON admin_users ((role)) WHERE role = 'owner'`;
    const countRows = await sql`SELECT COUNT(*)::int AS count FROM admin_users`;
    if (Number(countRows[0]?.count ?? 0) > 0) {
      return NextResponse.json({ error: "An administrator has already been created. Bootstrap is closed." }, { status: 409 });
    }

    const body = await request.json();
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (fullName.length < 2 || fullName.length > 160 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        password.length < 14 || password.length > 128) {
      return NextResponse.json({ error: "Provide a valid name, email, and password of at least 14 characters." }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const rows = await sql`
      INSERT INTO admin_users (full_name, email, password_hash, role)
      VALUES (${fullName}, ${email}, ${passwordHash}, 'owner')
      RETURNING id, full_name, email, role
    `;
    return NextResponse.json({ ok: true, admin: rows[0] }, { status: 201 });
  } catch (error) {
    const e = error as { code?: string };
    if (e.code === "23505") return NextResponse.json({ error: "That administrator email is already registered." }, { status: 409 });
    return NextResponse.json({ error: "Administrator setup failed." }, { status: 500 });
  }
}
