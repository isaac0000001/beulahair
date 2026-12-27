import { getDb } from "@/lib/db";

/**
 * Atomically accepts a verified TOTP step, consumes its login challenge,
 * and creates the administrator session. The caller must verify the TOTP
 * cryptographically and pass the matched counter returned by
 * findMatchingTotpStep. No session is issued unless every database step
 * succeeds in this single PostgreSQL statement.
 */
export async function completeAdminTotpLogin(input: {
  challengeTokenHash: string;
  matchedTotpStep: number;
  sessionTokenHash: string;
}): Promise<{ sessionId: string; adminId: string; expiresAt: string } | null> {
  if (
    !/^[a-f0-9]{64}$/i.test(input.challengeTokenHash) ||
    !/^[a-f0-9]{64}$/i.test(input.sessionTokenHash) ||
    !Number.isSafeInteger(input.matchedTotpStep) ||
    input.matchedTotpStep < 0
  ) {
    return null;
  }

  const sql = getDb();
  const rows = await sql`
    WITH candidate AS MATERIALIZED (
      SELECT c.id AS challenge_id, c.admin_user_id
      FROM admin_mfa_challenges c
      INNER JOIN admin_users a ON a.id = c.admin_user_id
      WHERE c.token_hash = ${input.challengeTokenHash}
        AND c.expires_at > NOW()
        AND c.attempts < 5
        AND a.status = 'active'
        AND a.mfa_enabled_at IS NOT NULL
        AND a.mfa_secret_encrypted IS NOT NULL
      FOR UPDATE OF c, a
    ),
    advanced AS (
      UPDATE admin_users a
      SET mfa_last_totp_step = ${input.matchedTotpStep},
          last_login_at = NOW()
      FROM candidate c
      WHERE a.id = c.admin_user_id
        AND a.status = 'active'
        AND (a.mfa_last_totp_step IS NULL OR a.mfa_last_totp_step < ${input.matchedTotpStep})
      RETURNING a.id
    ),
    consumed AS (
      DELETE FROM admin_mfa_challenges c
      USING candidate candidate_row, advanced
      WHERE c.id = candidate_row.challenge_id
        AND c.admin_user_id = advanced.id
      RETURNING c.admin_user_id
    ),
    issued AS (
      INSERT INTO auth_sessions (admin_user_id, token_hash, expires_at)
      SELECT consumed.admin_user_id, ${input.sessionTokenHash}, NOW() + INTERVAL '8 days'
      FROM consumed
      RETURNING id, admin_user_id, expires_at
    )
    SELECT id, admin_user_id, expires_at FROM issued
  `;

  const row = rows[0];
  if (!row) return null;
  return {
    sessionId: String(row.id),
    adminId: String(row.admin_user_id),
    expiresAt: (row.expires_at instanceof Date ? row.expires_at : new Date(String(row.expires_at))).toISOString(),
  };
}

/** Increment a failed challenge only while it is live and below its ceiling. */
export async function recordAdminMfaFailure(challengeTokenHash: string): Promise<number | null> {
  if (!/^[a-f0-9]{64}$/i.test(challengeTokenHash)) return null;
  const sql = getDb();
  const rows = await sql`
    UPDATE admin_mfa_challenges
    SET attempts = attempts + 1
    WHERE token_hash = ${challengeTokenHash}
      AND expires_at > NOW()
      AND attempts < 5
    RETURNING attempts
  `;
  return rows[0] ? Number(rows[0].attempts) : null;
}

/**
 * Atomically consumes a one-time recovery code and login challenge, then
 * creates the administrator session. Recovery-code hashes are never returned.
 */
export async function completeAdminRecoveryLogin(input: {
  challengeTokenHash: string;
  recoveryCodeHash: string;
  sessionTokenHash: string;
}): Promise<{ sessionId: string; adminId: string; expiresAt: string } | null> {
  if (
    !/^[a-f0-9]{64}$/i.test(input.challengeTokenHash) ||
    !/^[a-f0-9]{64}$/i.test(input.recoveryCodeHash) ||
    !/^[a-f0-9]{64}$/i.test(input.sessionTokenHash)
  ) {
    return null;
  }

  const sql = getDb();
  const rows = await sql`
    WITH candidate AS MATERIALIZED (
      SELECT c.id AS challenge_id, c.admin_user_id
      FROM admin_mfa_challenges c
      INNER JOIN admin_users a ON a.id = c.admin_user_id
      WHERE c.token_hash = ${input.challengeTokenHash}
        AND c.expires_at > NOW()
        AND c.attempts < 5
        AND a.status = 'active'
        AND a.mfa_enabled_at IS NOT NULL
        AND a.mfa_secret_encrypted IS NOT NULL
      FOR UPDATE OF c, a
    ),
    recovery_used AS (
      UPDATE admin_mfa_recovery_codes r
      SET used_at = NOW()
      FROM candidate c
      WHERE r.admin_user_id = c.admin_user_id
        AND r.code_hash = ${input.recoveryCodeHash}
        AND r.used_at IS NULL
      RETURNING r.admin_user_id
    ),
    consumed AS (
      DELETE FROM admin_mfa_challenges c
      USING candidate candidate_row, recovery_used
      WHERE c.id = candidate_row.challenge_id
        AND c.admin_user_id = recovery_used.admin_user_id
      RETURNING c.admin_user_id
    ),
    logged_in AS (
      UPDATE admin_users a
      SET last_login_at = NOW()
      FROM consumed
      WHERE a.id = consumed.admin_user_id
        AND a.status = 'active'
        AND a.mfa_enabled_at IS NOT NULL
        AND a.mfa_secret_encrypted IS NOT NULL
      RETURNING a.id
    ),
    issued AS (
      INSERT INTO auth_sessions (admin_user_id, token_hash, expires_at)
      SELECT logged_in.id, ${input.sessionTokenHash}, NOW() + INTERVAL '8 days'
      FROM logged_in
      RETURNING id, admin_user_id, expires_at
    )
    SELECT id, admin_user_id, expires_at FROM issued
  `;

  const row = rows[0];
  if (!row) return null;
  return {
    sessionId: String(row.id),
    adminId: String(row.admin_user_id),
    expiresAt: (row.expires_at instanceof Date ? row.expires_at : new Date(String(row.expires_at))).toISOString(),
  };
}
