import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { hashPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";
import { readBoundedJson } from "@/lib/request-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const address = getClientAddress(request);
    if (await isRateLimited(`admin-password-reset-confirm:ip:${address}`, 20, 15 * 60)) {
      return NextResponse.json(
        { error: "Too many reset attempts. Please wait and try again." },
        { status: 429, headers: { "Retry-After": "900" } }
      );
    }

    const parsed = await readBoundedJson(request, 8_192);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid password-reset request." }, { status: parsed.status });
    }
    const body = parsed.body;
    const token = typeof body.token === "string" ? body.token : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!token || token.length > 200 || password.length < 14 || password.length > 128) {
      return NextResponse.json({ error: "Use a valid reset link and a password of at least 14 characters." }, { status: 400 });
    }

    const tokenHash = digest(token);
    if (await isRateLimited(`admin-password-reset-confirm:token:${tokenHash}`, 5, 60 * 60)) {
      return NextResponse.json(
        { error: "Too many reset attempts. Please request a new reset link." },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }

    const sql = getDb();
    const validTokens = await sql`
      SELECT 1
      FROM admin_password_resets r
      INNER JOIN admin_users a ON a.id = r.admin_user_id
      WHERE r.token_hash = ${tokenHash}
        AND r.used_at IS NULL
        AND r.expires_at > NOW()
        AND a.status = 'active'
      LIMIT 1
    `;
    if (!validTokens.length) {
      return NextResponse.json(
        { error: "This reset link is invalid, expired, or already used. Please request a new one." },
        { status: 400 }
      );
    }

    // Only spend password-hashing CPU after the high-entropy reset token is validated.
    const passwordHash = await hashPassword(password);

    // Claim the token, change the password, and revoke sessions as one atomic statement.
    // Concurrent submissions cannot successfully reuse the same one-time token.
    const updated = await sql`
      WITH claimed AS (
        UPDATE admin_password_resets r
        SET used_at = NOW()
        WHERE r.token_hash = ${tokenHash}
          AND r.used_at IS NULL
          AND r.expires_at > NOW()
          AND EXISTS (
            SELECT 1 FROM admin_users a
            WHERE a.id = r.admin_user_id AND a.status = 'active'
          )
        RETURNING r.admin_user_id
      ),
      changed AS (
        UPDATE admin_users a
        SET password_hash = ${passwordHash}
        FROM claimed c
        WHERE a.id = c.admin_user_id AND a.status = 'active'
        RETURNING a.id
      ),
      revoked AS (
        DELETE FROM auth_sessions s
        USING changed c
        WHERE s.admin_user_id = c.id
        RETURNING s.id
      )
      SELECT id FROM changed
    `;

    if (!updated.length) {
      return NextResponse.json(
        { error: "This reset link is invalid, expired, or already used. Please request a new one." },
        { status: 400 }
      );
    }

    await sql`
      DELETE FROM admin_password_resets
      WHERE admin_user_id = ${updated[0].id}::uuid
        AND token_hash <> ${tokenHash}
    `;

    return NextResponse.json({
      ok: true,
      message: "Your administrator password has been changed. Please sign in with your new password."
    });
  } catch {
    return NextResponse.json({ error: "Could not reset your password. Please request a new link." }, { status: 500 });
  }
}
