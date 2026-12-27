import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";
import { readBoundedJson } from "@/lib/request-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const configuredSecret = process.env.ADMIN_BOOTSTRAP_SECRET;
  if (!configuredSecret || configuredSecret.length < 32) {
    return NextResponse.json({ error: "Admin bootstrap is not configured." }, { status: 503 });
  }

  try {
    const address = getClientAddress(request);
    if (await isRateLimited(`admin-bootstrap:ip:${address}`, 5, 60 * 60)) {
      return NextResponse.json(
        { error: "Too many setup attempts. Please wait and try again." },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }

    const suppliedSecret = request.headers.get("x-admin-bootstrap-secret") || "";
    const expectedBytes = Buffer.from(configuredSecret, "utf8");
    const suppliedBytes = Buffer.from(suppliedSecret, "utf8");
    const secretMatches =
      suppliedBytes.length === expectedBytes.length &&
      timingSafeEqual(suppliedBytes, expectedBytes);

    if (!secretMatches) {
      return NextResponse.json({ error: "Not authorized." }, { status: 401 });
    }

    const parsed = await readBoundedJson(request, 8_192);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid administrator setup request." }, { status: parsed.status });
    }
    const body = parsed.body;

    const sql = getDb();
    const countRows = await sql`SELECT COUNT(*)::int AS count FROM admin_users`;
    if (Number(countRows[0]?.count ?? 0) > 0) {
      return NextResponse.json({ error: "An administrator has already been created. Bootstrap is closed." }, { status: 409 });
    }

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
    if (e.code === "23505") return NextResponse.json({ error: "Administrator setup is already complete." }, { status: 409 });
    return NextResponse.json({ error: "Administrator setup failed." }, { status: 500 });
  }
}
