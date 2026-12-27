import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { verifyPassword } from "@/lib/auth";
import { createAdminSession } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";
import { readBoundedJson } from "@/lib/request-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MFA_CHALLENGE_COOKIE = "beulahairs_admin_mfa_challenge";
const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000;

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
      SELECT id, full_name, email, password_hash, role,
        mfa_enabled_at, mfa_secret_encrypted,
        (to_regclass('idx_admin_mfa_one_challenge_per_admin') IS NOT NULL) AS mfa_challenge_ready,
        EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = ANY(current_schemas(false)) AND table_name = 'admin_users' AND column_name = 'mfa_last_totp_step') AS mfa_replay_ready
      FROM admin_users
      WHERE email = ${email} AND status = 'active'
      LIMIT 1
    `;
    const admin = rows[0];
    if (!admin || !(await verifyPassword(password, String(admin.password_hash)))) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    if (admin.mfa_enabled_at) {
      // Never silently downgrade an enrolled administrator to password-only login.
      const encryptionKey = process.env.ADMIN_MFA_ENCRYPTION_KEY;
      if (admin.mfa_challenge_ready !== true || admin.mfa_replay_ready !== true || !admin.mfa_secret_encrypted || !encryptionKey || !/^[a-f0-9]{64}$/i.test(encryptionKey)) {
        return NextResponse.json(
          { error: "Multi-factor sign-in is temporarily unavailable. Contact the system owner." },
          { status: 503 }
        );
      }

      const challengeToken = randomBytes(32).toString("base64url");
      const challengeHash = createHash("sha256").update(challengeToken).digest("hex");
      await sql`
        INSERT INTO admin_mfa_challenges (admin_user_id, token_hash, expires_at, attempts)
        VALUES (${admin.id}::uuid, ${challengeHash}, NOW() + INTERVAL '5 minutes', 0)
        ON CONFLICT (admin_user_id) DO UPDATE
        SET token_hash = EXCLUDED.token_hash,
            expires_at = EXCLUDED.expires_at,
            attempts = 0,
            created_at = NOW()
      `;

      const response = NextResponse.json({
        ok: true,
        mfaRequired: true,
        message: "Enter the current code from your authenticator app to finish signing in.",
      }, { headers: { "Cache-Control": "no-store" } });
      response.cookies.set(MFA_CHALLENGE_COOKIE, challengeToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/api/admin/mfa/verify",
        expires: new Date(Date.now() + MFA_CHALLENGE_TTL_MS),
      });
      return response;
    }

    await createAdminSession(String(admin.id));
    await sql`UPDATE admin_users SET last_login_at = NOW() WHERE id = ${admin.id}::uuid`;
    return NextResponse.json({ ok: true, admin: { id: admin.id, fullName: admin.full_name, email: admin.email, role: admin.role } });
  } catch {
    return NextResponse.json({ error: "Admin sign in is temporarily unavailable." }, { status: 500 });
  }
}
