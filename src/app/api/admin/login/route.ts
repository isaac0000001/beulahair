import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { verifyPassword } from "@/lib/auth";
import { createAdminSession } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const validInput = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 &&
      password.length > 0 && password.length <= 128;

    const ip = request.headers.get("x-real-ip") ||
      request.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
    const ipHash = hash(ip);
    const emailHash = email ? hash(email) : "";
    const keys = [hash("admin-login-ip:" + ip), ...(email ? [hash("admin-login-email:" + email)] : [])];

    const sql = getDb();
    const limits = await sql`
      WITH requested AS MATERIALIZED (
        SELECT unnest(${keys}::text[]) AS bucket_key
      ),
      updated AS (
        INSERT INTO api_rate_limits (bucket_key, window_started_at, request_count, expires_at)
        SELECT bucket_key, NOW(), 1, NOW() + INTERVAL '16 minutes'
        FROM requested
        ON CONFLICT (bucket_key) DO UPDATE SET
          request_count = CASE
            WHEN api_rate_limits.window_started_at < NOW() - INTERVAL '15 minutes' THEN 1
            ELSE api_rate_limits.request_count + 1
          END,
          window_started_at = CASE
            WHEN api_rate_limits.window_started_at < NOW() - INTERVAL '15 minutes' THEN NOW()
            ELSE api_rate_limits.window_started_at
          END,
          expires_at = NOW() + INTERVAL '16 minutes'
        RETURNING request_count
      )
      SELECT COALESCE(MAX(request_count), 0)::integer AS attempts FROM updated
    `;
    const attempts = Number(limits[0]?.attempts || 0);
    if (attempts > 5) {
      await sql`
        INSERT INTO audit_logs (action, entity_type, details)
        VALUES ('admin_login_throttled', 'admin_auth',
          jsonb_build_object('ip_hash', ${ipHash}, 'email_hash', ${emailHash || null}, 'attempts', ${attempts}))
      `;
      return NextResponse.json({
        error: "Too many sign-in attempts. Access is temporarily paused. Please wait 15 minutes and try again."
      }, { status: 429, headers: { "Retry-After": "900" } });
    }

    if (!validInput) {
      await sql`
        INSERT INTO audit_logs (action, entity_type, details)
        VALUES ('admin_login_failed', 'admin_auth',
          jsonb_build_object('ip_hash', ${ipHash}, 'email_hash', ${emailHash || null}, 'attempts', ${attempts}))
      `;
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    const rows = await sql`
      SELECT id, full_name, email, password_hash, role
      FROM admin_users WHERE email = ${email} AND status = 'active' LIMIT 1
    `;
    const admin = rows[0];
    if (!admin || !(await verifyPassword(password, String(admin.password_hash)))) {
      await sql`
        INSERT INTO audit_logs (action, entity_type, details)
        VALUES ('admin_login_failed', 'admin_auth',
          jsonb_build_object('ip_hash', ${ipHash}, 'email_hash', ${emailHash}, 'attempts', ${attempts}))
      `;
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    await createAdminSession(String(admin.id));
    await sql`
      UPDATE admin_users SET last_login_at = NOW() WHERE id = ${admin.id}::uuid
    `;
    await sql`
      DELETE FROM api_rate_limits WHERE bucket_key = ANY(${keys}::text[])
    `;
    await sql`
      INSERT INTO audit_logs (actor_admin_id, action, entity_type, details)
      VALUES (${admin.id}::uuid, 'admin_login_succeeded', 'admin_auth',
        jsonb_build_object('ip_hash', ${ipHash}))
    `;
    return NextResponse.json({
      ok: true,
      admin: { id: admin.id, fullName: admin.full_name, email: admin.email, role: admin.role }
    });
  } catch {
    return NextResponse.json({ error: "Admin sign in is temporarily unavailable." }, { status: 500 });
  }
}
