import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { hashPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const token = typeof body.token === "string" ? body.token : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!token || token.length > 200 || password.length < 14 || password.length > 128) {
      return NextResponse.json({ error: "Use a valid reset link and a password of at least 14 characters." }, { status: 400 });
    }

    const sql = getDb();
    await sql`CREATE TABLE IF NOT EXISTS admin_password_resets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      admin_user_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      token_hash text NOT NULL UNIQUE,
      expires_at timestamptz NOT NULL,
      used_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT NOW()
    )`;
    const rows = await sql`
      SELECT r.id, r.admin_user_id
      FROM admin_password_resets r
      INNER JOIN admin_users a ON a.id = r.admin_user_id
      WHERE r.token_hash = ${digest(token)}
        AND r.used_at IS NULL
        AND r.expires_at > NOW()
        AND a.status = 'active'
      LIMIT 1
    `;
    const reset = rows[0];
    if (!reset) return NextResponse.json({ error: "This reset link is invalid or has expired. Please request a new one." }, { status: 400 });

    const passwordHash = await hashPassword(password);
    const updated = await sql`
      UPDATE admin_password_resets
      SET used_at = NOW()
      WHERE id = ${reset.id}::uuid AND used_at IS NULL AND expires_at > NOW()
      RETURNING admin_user_id
    `;
    if (!updated.length) return NextResponse.json({ error: "This reset link has already been used or expired. Please request a new one." }, { status: 400 });

    await sql`UPDATE admin_users SET password_hash = ${passwordHash} WHERE id = ${reset.admin_user_id}::uuid`;
    await sql`DELETE FROM auth_sessions WHERE admin_user_id = ${reset.admin_user_id}::uuid`;
    await sql`DELETE FROM admin_password_resets WHERE admin_user_id = ${reset.admin_user_id}::uuid AND id <> ${reset.id}::uuid`;
    return NextResponse.json({ ok: true, message: "Your administrator password has been changed. Please sign in with your new password." });
  } catch {
    return NextResponse.json({ error: "Could not reset your password. Please request a new link." }, { status: 500 });
  }
}
