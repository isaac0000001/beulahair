import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import pg from "pg";

const databaseUrl = process.env.TEST_DATABASE_URL;
const { Client } = pg;

test("PostgreSQL administrator session and MFA schema integration", { skip: !databaseUrl }, async (t) => {
  const client = new Client({ connectionString: databaseUrl });
  const schema = `beulahairs_test_${process.pid}_${Date.now()}`;
  await client.connect();

  try {
    await client.query(`CREATE SCHEMA "${schema}"`);
    await client.query(`SET search_path TO "${schema}"`);

    await client.query(`
      CREATE TABLE admin_users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        full_name VARCHAR(160) NOT NULL,
        email VARCHAR(254) NOT NULL UNIQUE,
        password_hash TEXT NOT NULL DEFAULT 'test-only',
        role VARCHAR(20) NOT NULL DEFAULT 'admin' CHECK (role IN ('owner', 'admin', 'manager')),
        status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
        last_login_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE customers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(254) NOT NULL UNIQUE
      );
      CREATE TABLE auth_sessions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
        admin_user_id UUID REFERENCES admin_users(id) ON DELETE CASCADE,
        token_hash CHAR(64) NOT NULL UNIQUE,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT auth_sessions_one_owner CHECK (
          (customer_id IS NOT NULL AND admin_user_id IS NULL) OR
          (customer_id IS NULL AND admin_user_id IS NOT NULL)
        )
      );
      CREATE INDEX idx_sessions_admin ON auth_sessions(admin_user_id);
      CREATE UNIQUE INDEX idx_admin_single_owner ON admin_users ((role)) WHERE role = 'owner';
    `);

    const migration = await readFile(
      new URL("../database/migrations/019_admin_mfa_foundation.sql", import.meta.url),
      "utf8",
    );
    await client.query(migration);
    await client.query(migration); // Verify the foundation migration is repeatable.

    const replayMigration = await readFile(
      new URL("../database/migrations/020_admin_mfa_totp_replay_protection.sql", import.meta.url),
      "utf8",
    );
    await client.query(replayMigration);
    await client.query(replayMigration); // Verify replay protection migration is repeatable.

    const singleChallengeMigration = await readFile(
      new URL("../database/migrations/021_admin_mfa_single_challenge.sql", import.meta.url),
      "utf8",
    );
    await client.query(singleChallengeMigration);
    await client.query(singleChallengeMigration); // Verify the challenge uniqueness migration is repeatable.

    const insertAdmin = async (email, role = "admin", status = "active") => {
      const result = await client.query(
        "INSERT INTO admin_users (full_name, email, role, status) VALUES ($1, $2, $3, $4) RETURNING id",
        [email, email, role, status],
      );
      return result.rows[0].id;
    };

    await t.test("persists an administrator session and retrieves it by token hash", async () => {
      const adminId = await insertAdmin("owner@example.test", "owner");
      const tokenHash = "a".repeat(64);
      await client.query(
        "INSERT INTO auth_sessions (admin_user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '8 days')",
        [adminId, tokenHash],
      );
      const result = await client.query(`
        SELECT a.id, a.full_name, a.email, a.role, a.status, s.expires_at
        FROM auth_sessions s
        INNER JOIN admin_users a ON a.id = s.admin_user_id
        WHERE s.token_hash = $1 AND s.expires_at > NOW()
        LIMIT 1
      `, [tokenHash]);
      assert.equal(result.rowCount, 1);
      assert.equal(result.rows[0].id, adminId);
      assert.equal(result.rows[0].status, "active");
    });

    await t.test("rejects suspended administrators and excludes expired sessions", async () => {
      const suspendedId = await insertAdmin("suspended@example.test", "admin", "suspended");
      const suspendedHash = "b".repeat(64);
      await client.query(
        "INSERT INTO auth_sessions (admin_user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '1 day')",
        [suspendedId, suspendedHash],
      );
      const suspended = await client.query(`
        SELECT a.status, s.expires_at
        FROM auth_sessions s JOIN admin_users a ON a.id = s.admin_user_id
        WHERE s.token_hash = $1 AND s.expires_at > NOW()
      `, [suspendedHash]);
      assert.equal(suspended.rows[0].status, "suspended");

      const activeId = await insertAdmin("expired@example.test");
      const expiredHash = "c".repeat(64);
      await client.query(
        "INSERT INTO auth_sessions (admin_user_id, token_hash, expires_at) VALUES ($1, $2, NOW() - INTERVAL '1 second')",
        [activeId, expiredHash],
      );
      const expired = await client.query(
        "SELECT id FROM auth_sessions WHERE token_hash = $1 AND expires_at > NOW()",
        [expiredHash],
      );
      assert.equal(expired.rowCount, 0);
    });

    await t.test("logout deletion removes only the administrator session", async () => {
      const adminId = await insertAdmin("logout@example.test");
      const customerResult = await client.query(
        "INSERT INTO customers (email) VALUES ('customer@example.test') RETURNING id",
      );
      const adminHash = "d".repeat(64);
      const customerHash = "e".repeat(64);
      await client.query(
        "INSERT INTO auth_sessions (admin_user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '1 day')",
        [adminId, adminHash],
      );
      await client.query(
        "INSERT INTO auth_sessions (customer_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '1 day')",
        [customerResult.rows[0].id, customerHash],
      );
      await client.query(
        "DELETE FROM auth_sessions WHERE token_hash = $1 AND admin_user_id IS NOT NULL",
        [adminHash],
      );
      const remaining = await client.query(
        "SELECT token_hash FROM auth_sessions WHERE token_hash = $1",
        [customerHash],
      );
      assert.equal(remaining.rowCount, 1);
    });

    await t.test("revoking other sessions preserves the current session and other administrators", async () => {
      const firstAdmin = await insertAdmin("sessions-one@example.test");
      const secondAdmin = await insertAdmin("sessions-two@example.test");
      const currentHash = "f".repeat(64);
      const otherHash = "1".repeat(64);
      const unrelatedHash = "2".repeat(64);
      for (const [adminId, hash] of [
        [firstAdmin, currentHash],
        [firstAdmin, otherHash],
        [secondAdmin, unrelatedHash],
      ]) {
        await client.query(
          "INSERT INTO auth_sessions (admin_user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '1 day')",
          [adminId, hash],
        );
      }
      const deleted = await client.query(`
        DELETE FROM auth_sessions
        WHERE admin_user_id = $1 AND token_hash <> $2
        RETURNING id
      `, [firstAdmin, currentHash]);
      assert.equal(deleted.rowCount, 1);
      const remaining = await client.query(
        "SELECT token_hash FROM auth_sessions WHERE admin_user_id = $1 ORDER BY token_hash",
        [firstAdmin],
      );
      assert.deepEqual(remaining.rows.map(row => row.token_hash.trim()), [currentHash]);
      const unrelated = await client.query(
        "SELECT id FROM auth_sessions WHERE admin_user_id = $1 AND token_hash = $2",
        [secondAdmin, unrelatedHash],
      );
      assert.equal(unrelated.rowCount, 1);
    });

    await t.test("enforces one owner account and one-owner-per-session constraints", async () => {
      const ownerCount = await client.query("SELECT COUNT(*)::int AS count FROM admin_users WHERE role = 'owner'");
      assert.equal(ownerCount.rows[0].count, 1);
      await assert.rejects(
        insertAdmin("second-owner@example.test", "owner"),
        /idx_admin_single_owner|duplicate key/i,
      );
      const adminId = await insertAdmin("constraint-admin@example.test");
      await assert.rejects(
        client.query(
          "INSERT INTO auth_sessions (admin_user_id, customer_id, token_hash, expires_at) VALUES ($1, gen_random_uuid(), $2, NOW() + INTERVAL '1 day')",
          [adminId, "3".repeat(64)],
        ),
        /auth_sessions_one_owner|check constraint/i,
      );
    });

    await t.test("creates one-time recovery codes and atomically consumes each once", async () => {
      const adminId = await insertAdmin("mfa@example.test");
      const hash = "4".repeat(64);
      await client.query(
        "INSERT INTO admin_mfa_recovery_codes (admin_user_id, code_hash) VALUES ($1, $2)",
        [adminId, hash],
      );
      const firstUse = await client.query(`
        UPDATE admin_mfa_recovery_codes
        SET used_at = NOW()
        WHERE admin_user_id = $1 AND code_hash = $2 AND used_at IS NULL
        RETURNING id
      `, [adminId, hash]);
      const secondUse = await client.query(`
        UPDATE admin_mfa_recovery_codes
        SET used_at = NOW()
        WHERE admin_user_id = $1 AND code_hash = $2 AND used_at IS NULL
        RETURNING id
      `, [adminId, hash]);
      assert.equal(firstUse.rowCount, 1);
      assert.equal(secondUse.rowCount, 0);
    });

    await t.test("limits MFA challenge attempts to the schema's five-attempt ceiling", async () => {
      const adminId = await insertAdmin("challenge-ceiling@example.test");
      await assert.rejects(
        client.query(
          "INSERT INTO admin_mfa_challenges (admin_user_id, token_hash, expires_at, attempts) VALUES ($1, $2, NOW() + INTERVAL '5 minutes', 6)",
          [adminId, "5".repeat(64)],
        ),
        /admin_mfa_challenges_attempts_check|check constraint/i,
      );
    });

    await t.test("limits MFA challenge attempts to five", async () => {
      const adminId = await insertAdmin("challenge-attempts@example.test");
      const tokenHash = "5".repeat(64);
      await client.query("INSERT INTO admin_mfa_challenges (admin_user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '5 minutes')", [adminId, tokenHash]);
      const increment = "UPDATE admin_mfa_challenges SET attempts = attempts + 1 WHERE token_hash = $1 AND expires_at > NOW() AND attempts < 5 RETURNING attempts";
      for (let attempt = 1; attempt <= 5; attempt += 1) {
        const result = await client.query(increment, [tokenHash]);
        assert.equal(result.rows[0].attempts, attempt);
      }
      const locked = await client.query(increment, [tokenHash]);
      assert.equal(locked.rowCount, 0);
      await assert.rejects(
        client.query("INSERT INTO admin_mfa_challenges (admin_user_id, token_hash, expires_at, attempts) VALUES ($1, $2, NOW() + INTERVAL '5 minutes', 6)", [adminId, "6".repeat(64)]),
        /admin_mfa_challenges_attempts_check|check constraint/i,
      );
    });

    await t.test("accepts each TOTP time step only once and rejects older steps", async () => {
      const adminId = await insertAdmin("totp-replay@example.test");
      const acceptedStep = 58_000_000;
      const updateStep = "UPDATE admin_users SET mfa_last_totp_step = $2 WHERE id = $1 AND status = 'active' AND (mfa_last_totp_step IS NULL OR mfa_last_totp_step < $2) RETURNING mfa_last_totp_step";
      const first = await client.query(updateStep, [adminId, acceptedStep]);
      assert.equal(first.rowCount, 1);
      assert.equal(Number(first.rows[0].mfa_last_totp_step), acceptedStep);
      const replay = await client.query(updateStep, [adminId, acceptedStep]);
      assert.equal(replay.rowCount, 0);
      const stale = await client.query(updateStep, [adminId, acceptedStep - 1]);
      assert.equal(stale.rowCount, 0);
      const nextStep = await client.query(updateStep, [adminId, acceptedStep + 1]);
      assert.equal(nextStep.rowCount, 1);
    });

    await t.test("allows only one concurrent acceptance of a TOTP time step", async () => {
      const adminId = await insertAdmin("totp-concurrent@example.test");
      const contender = new Client({ connectionString: databaseUrl });
      await contender.connect();
      try {
        await contender.query(`SET search_path TO "${schema}"`);
        const step = "58000001";
        const updateStep = (db) => db.query(`
          UPDATE admin_users
          SET mfa_last_totp_step = $2
          WHERE id = $1 AND status = 'active'
            AND (mfa_last_totp_step IS NULL OR mfa_last_totp_step < $2)
          RETURNING id
        `, [adminId, step]);
        const outcomes = await Promise.all([updateStep(client), updateStep(contender)]);
        assert.deepEqual(outcomes.map(result => result.rowCount).sort(), [0, 1]);
        const replay = await client.query(
          "UPDATE admin_users SET mfa_last_totp_step = $2 WHERE id = $1 AND (mfa_last_totp_step IS NULL OR mfa_last_totp_step < $2) RETURNING id",
          [adminId, step],
        );
        assert.equal(replay.rowCount, 0);
      } finally {
        await contender.end();
      }
    });

    await t.test("consumes a login challenge only once under concurrent requests", async () => {
      const adminId = await insertAdmin("challenge-concurrent@example.test");
      const tokenHash = "8".repeat(64);
      await client.query(
        "INSERT INTO admin_mfa_challenges (admin_user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '5 minutes')",
        [adminId, tokenHash],
      );
      const contender = new Client({ connectionString: databaseUrl });
      await contender.connect();
      try {
        await contender.query(`SET search_path TO "${schema}"`);
        const consume = (db) => db.query(`
          DELETE FROM admin_mfa_challenges
          WHERE token_hash = $1 AND admin_user_id = $2
            AND expires_at > NOW() AND attempts < 5
          RETURNING admin_user_id
        `, [tokenHash, adminId]);
        const outcomes = await Promise.all([consume(client), consume(contender)]);
        assert.deepEqual(outcomes.map(result => result.rowCount).sort(), [0, 1]);
      } finally {
        await contender.end();
      }
    });

    await t.test("atomically consumes an MFA challenge, advances TOTP, and issues exactly one session", async () => {
      const adminId = await insertAdmin("atomic-mfa@example.test");
      await client.query(
        "UPDATE admin_users SET mfa_enabled_at = NOW(), mfa_secret_encrypted = 'test-encrypted-secret' WHERE id = $1",
        [adminId],
      );
      const step = "58000002";
      const atomicLogin = (db, challengeHash, sessionHash) => db.query(`
        WITH candidate AS MATERIALIZED (
          SELECT c.id AS challenge_id, c.admin_user_id
          FROM admin_mfa_challenges c
          INNER JOIN admin_users a ON a.id = c.admin_user_id
          WHERE c.token_hash = $1
            AND c.expires_at > NOW()
            AND c.attempts < 5
            AND a.status = 'active'
            AND a.mfa_enabled_at IS NOT NULL
            AND a.mfa_secret_encrypted IS NOT NULL
          FOR UPDATE OF c, a
        ),
        advanced AS (
          UPDATE admin_users a
          SET mfa_last_totp_step = $3, last_login_at = NOW()
          FROM candidate c
          WHERE a.id = c.admin_user_id
            AND a.status = 'active'
            AND (a.mfa_last_totp_step IS NULL OR a.mfa_last_totp_step < $3)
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
          SELECT consumed.admin_user_id, $2, NOW() + INTERVAL '8 days'
          FROM consumed
          RETURNING id, admin_user_id, expires_at
        )
        SELECT id, admin_user_id, expires_at FROM issued
      `, [challengeHash, sessionHash, step]);

      // An unknown challenge must not advance the administrator's TOTP counter.
      const invalid = await atomicLogin(client, "9".repeat(64), "a".repeat(64));
      assert.equal(invalid.rowCount, 0);
      const beforeValid = await client.query(
        "SELECT mfa_last_totp_step FROM admin_users WHERE id = $1",
        [adminId],
      );
      assert.equal(beforeValid.rows[0].mfa_last_totp_step, null);

      const challengeHash = "7".repeat(64);
      await client.query(
        "INSERT INTO admin_mfa_challenges (admin_user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '5 minutes')",
        [adminId, challengeHash],
      );
      const contender = new Client({ connectionString: databaseUrl });
      await contender.connect();
      try {
        await contender.query(`SET search_path TO "${schema}"`);
        const outcomes = await Promise.all([
          atomicLogin(client, challengeHash, "9".repeat(64)),
          atomicLogin(contender, challengeHash, "0".repeat(64)),
        ]);
        assert.deepEqual(outcomes.map(result => result.rowCount).sort(), [0, 1]);
      } finally {
        await contender.end();
      }

      const persisted = await client.query(`
        SELECT a.mfa_last_totp_step,
          (SELECT COUNT(*)::int FROM admin_mfa_challenges WHERE token_hash = $2) AS challenges,
          (SELECT COUNT(*)::int FROM auth_sessions WHERE admin_user_id = $1) AS sessions
        FROM admin_users a WHERE a.id = $1
      `, [adminId, challengeHash]);
      assert.equal(Number(persisted.rows[0].mfa_last_totp_step), Number(step));
      assert.equal(persisted.rows[0].challenges, 0);
      assert.equal(persisted.rows[0].sessions, 1);
    });

    await t.test("enables MFA and creates all recovery-code hashes atomically once", async () => {
      const adminId = await insertAdmin("mfa-enrol-atomic@example.test");
      const pendingSecret = "test-pending-encrypted-secret";
      await client.query(
        "UPDATE admin_users SET mfa_pending_secret_encrypted = $2 WHERE id = $1",
        [adminId, pendingSecret],
      );
      const hashes = Array.from({ length: 10 }, (_, index) => String(index + 1).padStart(64, "0"));
      const matchedStep = 58000003;
      const confirm = (db) => db.query(`
        WITH enabled AS (
          UPDATE admin_users
          SET mfa_secret_encrypted = mfa_pending_secret_encrypted,
              mfa_pending_secret_encrypted = NULL,
              mfa_enabled_at = NOW(),
              mfa_last_totp_step = $3
          WHERE id = $1
            AND status = 'active'
            AND mfa_enabled_at IS NULL
            AND mfa_pending_secret_encrypted = $2
          RETURNING id
        ),
        recovery AS (
          INSERT INTO admin_mfa_recovery_codes (admin_user_id, code_hash)
          SELECT enabled.id, hashes.code_hash
          FROM enabled
          CROSS JOIN LATERAL jsonb_array_elements_text($4::jsonb) AS hashes(code_hash)
          RETURNING id
        )
        SELECT enabled.id, COUNT(recovery.id)::int AS recovery_count
        FROM enabled LEFT JOIN recovery ON TRUE
        GROUP BY enabled.id
      `, [adminId, pendingSecret, matchedStep, JSON.stringify(hashes)]);

      const contender = new Client({ connectionString: databaseUrl });
      await contender.connect();
      try {
        await contender.query(`SET search_path TO "${schema}"`);
        const outcomes = await Promise.all([confirm(client), confirm(contender)]);
        assert.deepEqual(outcomes.map(result => result.rowCount).sort(), [0, 1]);
        assert.equal(Number(outcomes.find(result => result.rowCount === 1).rows[0].recovery_count), 10);
      } finally {
        await contender.end();
      }

      const persisted = await client.query(`
        SELECT mfa_enabled_at, mfa_secret_encrypted, mfa_pending_secret_encrypted, mfa_last_totp_step,
          (SELECT COUNT(*)::int FROM admin_mfa_recovery_codes WHERE admin_user_id = $1) AS recovery_count
        FROM admin_users WHERE id = $1
      `, [adminId]);
      assert.ok(persisted.rows[0].mfa_enabled_at);
      assert.equal(persisted.rows[0].mfa_secret_encrypted, pendingSecret);
      assert.equal(persisted.rows[0].mfa_pending_secret_encrypted, null);
      assert.equal(Number(persisted.rows[0].mfa_last_totp_step), matchedStep);
      assert.equal(persisted.rows[0].recovery_count, 10);
    });

    await t.test("atomically consumes a recovery code and MFA challenge before issuing a session", async () => {
      const adminId = await insertAdmin("recovery-login-atomic@example.test");
      const challengeHash = "a".repeat(64);
      const recoveryHash = "b".repeat(64);
      const sessionHash = "g".repeat(64);
      await client.query(
        "UPDATE admin_users SET mfa_enabled_at = NOW(), mfa_secret_encrypted = 'test-encrypted-secret' WHERE id = $1",
        [adminId],
      );
      await client.query(
        "INSERT INTO admin_mfa_challenges (admin_user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '5 minutes')",
        [adminId, challengeHash],
      );
      await client.query(
        "INSERT INTO admin_mfa_recovery_codes (admin_user_id, code_hash) VALUES ($1, $2)",
        [adminId, recoveryHash],
      );
      const recoveryLogin = (db, tokenHash) => db.query(`
        WITH candidate AS MATERIALIZED (
          SELECT c.id AS challenge_id, c.admin_user_id
          FROM admin_mfa_challenges c
          INNER JOIN admin_users a ON a.id = c.admin_user_id
          WHERE c.token_hash = $1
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
            AND r.code_hash = $2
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
          SELECT logged_in.id, $3, NOW() + INTERVAL '8 days'
          FROM logged_in
          RETURNING id
        )
        SELECT id FROM issued
      `, [challengeHash, recoveryHash, tokenHash]);

      const contender = new Client({ connectionString: databaseUrl });
      await contender.connect();
      try {
        await contender.query(`SET search_path TO "${schema}"`);
        const outcomes = await Promise.all([
          recoveryLogin(client, sessionHash),
          recoveryLogin(contender, "h".repeat(64)),
        ]);
        assert.deepEqual(outcomes.map(result => result.rowCount).sort(), [0, 1]);
      } finally {
        await contender.end();
      }
      const state = await client.query(`
        SELECT used_at,
          (SELECT COUNT(*)::int FROM admin_mfa_challenges WHERE token_hash = $2) AS challenge_count,
          (SELECT COUNT(*)::int FROM auth_sessions WHERE admin_user_id = $1) AS session_count
        FROM admin_mfa_recovery_codes
        WHERE admin_user_id = $1 AND code_hash = $3
      `, [adminId, challengeHash, recoveryHash]);
      assert.ok(state.rows[0].used_at);
      assert.equal(state.rows[0].challenge_count, 0);
      assert.equal(state.rows[0].session_count, 1);
    });

  } finally {
    await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`).catch(() => {});
    await client.end();
  }
});
