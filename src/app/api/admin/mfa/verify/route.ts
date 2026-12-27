import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isRateLimited } from "@/lib/rate-limit";
import { readBoundedJson } from "@/lib/request-body";
import {
  decryptTotpSecret,
  findMatchingTotpStep,
  hashRecoveryCode,
} from "@/lib/admin-mfa-crypto.mjs";
import {
  completeAdminRecoveryLogin,
  completeAdminTotpLogin,
  recordAdminMfaFailure,
} from "@/lib/admin-mfa-login";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHALLENGE_COOKIE = "beulahairs_admin_mfa_challenge";
const SESSION_COOKIE = "beulahairs_admin_session";

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function clearChallenge(response: NextResponse) {
  response.cookies.set(CHALLENGE_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/admin/mfa/verify",
    expires: new Date(0),
  });
}

export async function POST(request: NextRequest) {
  const parsed = await readBoundedJson(request, 8_192);
  if (!parsed.ok) {
    return NextResponse.json({ error: "Invalid verification request." }, { status: parsed.status });
  }

  const rawChallenge = request.cookies.get(CHALLENGE_COOKIE)?.value;
  if (!rawChallenge || rawChallenge.length < 40 || rawChallenge.length > 128) {
    const response = NextResponse.json({ error: "This sign-in challenge has expired. Sign in again." }, { status: 401 });
    clearChallenge(response);
    return response;
  }

  const challengeHash = hash(rawChallenge);
  try {
    if (await isRateLimited(`admin-mfa-verify:${challengeHash}`, 8, 15 * 60)) {
      return NextResponse.json({ error: "Too many verification attempts. Sign in again later." }, {
        status: 429,
        headers: { "Retry-After": "900" },
      });
    }

    const code = typeof parsed.body.code === "string" ? parsed.body.code.trim() : "";
    const recoveryCode = typeof parsed.body.recoveryCode === "string" ? parsed.body.recoveryCode.trim() : "";
    if ((!code && !recoveryCode) || (code && recoveryCode)) {
      return NextResponse.json({ error: "Enter an authenticator code or one recovery code." }, { status: 400 });
    }
    if (code && !/^\d{6}$/.test(code)) {
      const attempts = await recordAdminMfaFailure(challengeHash);
      const response = NextResponse.json({ error: "The authenticator code is incorrect." }, { status: 401 });
      if (attempts === null || attempts >= 5) clearChallenge(response);
      return response;
    }

    const sql = getDb();
    const key = process.env.ADMIN_MFA_ENCRYPTION_KEY;
    if (!key || !/^[a-f0-9]{64}$/i.test(key)) {
      return NextResponse.json({ error: "Multi-factor sign-in is temporarily unavailable." }, { status: 503 });
    }

    const admins = await sql`
      SELECT a.id, a.mfa_secret_encrypted
      FROM admin_mfa_challenges c
      INNER JOIN admin_users a ON a.id = c.admin_user_id
      WHERE c.token_hash = ${challengeHash}
        AND c.expires_at > NOW()
        AND c.attempts < 5
        AND a.status = 'active'
        AND a.mfa_enabled_at IS NOT NULL
        AND a.mfa_secret_encrypted IS NOT NULL
      LIMIT 1
    `;
    const admin = admins[0];
    if (!admin) {
      const response = NextResponse.json({ error: "This sign-in challenge is invalid or expired. Sign in again." }, { status: 401 });
      clearChallenge(response);
      return response;
    }

    const sessionToken = randomBytes(32).toString("base64url");
    const sessionTokenHash = hash(sessionToken);
    let session = null;

    if (code) {
      const secret = decryptTotpSecret(String(admin.mfa_secret_encrypted), key);
      const matchedStep = findMatchingTotpStep(secret, code);
      if (matchedStep !== null) {
        session = await completeAdminTotpLogin({
          challengeTokenHash: challengeHash,
          matchedTotpStep: matchedStep,
          sessionTokenHash,
        });
      }
    } else {
      const recoveryHash = hashRecoveryCode(recoveryCode);
      if (recoveryHash) {
        session = await completeAdminRecoveryLogin({
          challengeTokenHash: challengeHash,
          recoveryCodeHash: recoveryHash,
          sessionTokenHash,
        });
      }
    }

    if (!session) {
      const attempts = await recordAdminMfaFailure(challengeHash);
      const response = NextResponse.json({
        error: attempts === null || attempts >= 5
          ? "Verification failed or the challenge has expired. Sign in again."
          : "The authenticator or recovery code is incorrect.",
      }, { status: 401 });
      if (attempts === null || attempts >= 5) clearChallenge(response);
      return response;
    }

    await sql`UPDATE admin_users SET last_login_at = NOW() WHERE id = ${session.adminId}::uuid`;
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: new Date(session.expiresAt),
    });
    clearChallenge(response);
    return response;
  } catch {
    return NextResponse.json({ error: "Multi-factor verification is temporarily unavailable." }, { status: 503 });
  }
}
