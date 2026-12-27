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
      const adminId = await insertAdmin("challenge@example.test");
      await assert.rejects(
        client.query(
          "INSERT INTO admin_mfa_challenges (admin_user_id, token_hash, expires_at, attempts) VALUES ($1, $2, NOW() + INTERVAL '5 minutes', 6)",
          [adminId, "5".repeat(64)],
        ),
        /admin_mfa_challenges_attempts_check|check constraint/i,
      );
    });
  } finally {
    await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`).catch(() => {});
    await client.end();
  }
});
