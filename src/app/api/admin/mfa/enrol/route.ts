import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";
import {
  createRecoveryCodes,
  createTotpUri,
  decryptTotpSecret,
  encryptTotpSecret,
  findMatchingTotpStep,
  generateTotpSecret,
  hashRecoveryCode,
} from "@/lib/admin-mfa-crypto.mjs";
import { readBoundedJson } from "@/lib/request-body";
import { isRateLimited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function encryptionKey() {
  const key = process.env.ADMIN_MFA_ENCRYPTION_KEY;
  if (!key || !/^[a-f0-9]{64}$/i.test(key)) {
    throw new Error("Administrator MFA is not configured on this deployment.");
  }
  return key;
}

async function loadAdmin(adminId: string) {
  const sql = getDb();
  const rows = await sql`
    SELECT id, email, password_hash, status, mfa_enabled_at,
      mfa_pending_secret_encrypted,
      (to_regclass('idx_admin_mfa_one_challenge_per_admin') IS NOT NULL) AS challenge_ready,
      EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = ANY(current_schemas(false)) AND table_name = 'admin_users' AND column_name = 'mfa_last_totp_step') AS replay_ready
    FROM admin_users
    WHERE id = ${adminId}::uuid
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function GET() {
  try {
    encryptionKey();
    const session = await getCurrentAdmin();
    if (!session) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
    const admin = await loadAdmin(String(session.id));
    if (!admin || admin.status !== "active") {
      return NextResponse.json({ error: "Administrator account is unavailable." }, { status: 403 });
    }
    if (admin.challenge_ready !== true || admin.replay_ready !== true) {
      return NextResponse.json({ available: false, enabled: false, pending: false, message: "MFA setup is awaiting a required database migration." }, { status: 503 });
    }
    return NextResponse.json({
      available: true,
      enabled: Boolean(admin.mfa_enabled_at),
      pending: Boolean(admin.mfa_pending_secret_encrypted),
    });
  } catch {
    return NextResponse.json({
      available: false,
      enabled: false,
      pending: false,
      message: "MFA setup is not available on this deployment yet.",
    }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const parsed = await readBoundedJson(request, 8_192);
  if (!parsed.ok) {
    return NextResponse.json({ error: "Invalid MFA request." }, { status: parsed.status });
  }

  try {
    const session = await getCurrentAdmin();
    if (!session) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });

    const action = parsed.body.action;
    const password = typeof parsed.body.password === "string" ? parsed.body.password : "";
    if (!password || password.length > 128) {
      return NextResponse.json({ error: "Enter your current administrator password." }, { status: 400 });
    }

    const admin = await loadAdmin(String(session.id));
    if (!admin || admin.status !== "active") {
      return NextResponse.json({ error: "Administrator account is unavailable." }, { status: 403 });
    }
    if (admin.challenge_ready !== true) {
      return NextResponse.json({ error: "MFA setup is awaiting a required database migration." }, { status: 503 });
    }
    if (!(await verifyPassword(password, String(admin.password_hash)))) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
    }

    const key = encryptionKey();
    const sql = getDb();

    if (action === "start") {
      if (admin.mfa_enabled_at) {
        return NextResponse.json({ error: "MFA is already enabled for this account." }, { status: 409 });
      }
      const limited = await isRateLimited(`admin-mfa-enrol-start:${session.id}`, 5, 60 * 60);
      if (limited) {
        return NextResponse.json({ error: "Too many setup attempts. Try again later." }, {
          status: 429,
          headers: { "Retry-After": "3600" },
        });
      }

      const secret = generateTotpSecret();
      const encrypted = encryptTotpSecret(secret, key);
      const updated = await sql`
        UPDATE admin_users
        SET mfa_pending_secret_encrypted = ${encrypted}
        WHERE id = ${session.id}::uuid
          AND status = 'active'
          AND mfa_enabled_at IS NULL
        RETURNING id
      `;
      if (!updated.length) {
        return NextResponse.json({ error: "MFA cannot be started for this account." }, { status: 409 });
      }

      return NextResponse.json({
        ok: true,
        secret,
        otpauthUri: createTotpUri({ secret, accountName: String(admin.email) }),
        instructions: "Add this account to your authenticator app, then enter its current six-digit code to confirm setup.",
      }, { headers: { "Cache-Control": "no-store" } });
    }

    if (action === "confirm") {
      if (admin.mfa_enabled_at) {
        return NextResponse.json({ error: "MFA is already enabled for this account." }, { status: 409 });
      }
      const limited = await isRateLimited(`admin-mfa-enrol-confirm:${session.id}`, 8, 15 * 60);
      if (limited) {
        return NextResponse.json({ error: "Too many verification attempts. Try again later." }, {
          status: 429,
          headers: { "Retry-After": "900" },
        });
      }

      const code = typeof parsed.body.code === "string" ? parsed.body.code : "";
      if (!/^\d{6}$/.test(code) || !admin.mfa_pending_secret_encrypted) {
        return NextResponse.json({ error: "Start MFA setup and enter a valid six-digit authenticator code." }, { status: 400 });
      }

      const secret = decryptTotpSecret(String(admin.mfa_pending_secret_encrypted), key);
      const matchedStep = findMatchingTotpStep(secret, code);
      if (matchedStep === null) {
        return NextResponse.json({ error: "That authenticator code is not valid. Check your device clock and try again." }, { status: 400 });
      }

      const recoveryCodes = createRecoveryCodes(10);
      const recoveryHashes = recoveryCodes.map(hashRecoveryCode);
      if (recoveryHashes.some(hash => !hash)) {
        return NextResponse.json({ error: "Could not prepare recovery codes. Please try again." }, { status: 500 });
      }

      const rows = await sql`
        WITH enabled AS (
          UPDATE admin_users
          SET mfa_secret_encrypted = mfa_pending_secret_encrypted,
              mfa_pending_secret_encrypted = NULL,
              mfa_enabled_at = NOW(),
              mfa_last_totp_step = ${matchedStep}
          WHERE id = ${session.id}::uuid
            AND status = 'active'
            AND mfa_enabled_at IS NULL
            AND mfa_pending_secret_encrypted = ${admin.mfa_pending_secret_encrypted}
          RETURNING id
        ),
        recovery AS (
          INSERT INTO admin_mfa_recovery_codes (admin_user_id, code_hash)
          SELECT enabled.id, hashes.code_hash
          FROM enabled
          CROSS JOIN LATERAL jsonb_array_elements_text(${JSON.stringify(recoveryHashes)}::jsonb) AS hashes(code_hash)
          RETURNING id
        )
        SELECT enabled.id, COUNT(recovery.id)::int AS recovery_count
        FROM enabled LEFT JOIN recovery ON TRUE
        GROUP BY enabled.id
      `;

      if (!rows.length || Number(rows[0].recovery_count) !== recoveryCodes.length) {
        return NextResponse.json({ error: "MFA setup could not be completed. Start again and retry." }, { status: 409 });
      }

      return NextResponse.json({
        ok: true,
        enabled: true,
        recoveryCodes,
        message: "MFA is enabled. Save these recovery codes now; they will not be shown again.",
      }, { headers: { "Cache-Control": "no-store" } });
    }

    return NextResponse.json({ error: "Unsupported MFA action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "MFA setup is temporarily unavailable. No security setting was changed." }, { status: 503 });
  }
}
