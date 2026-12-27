import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import {
  createAdminSessionService,
  destroyAdminSessionService,
  getCurrentAdminService,
} from "@/lib/admin-session-service.mjs";
import {
  listAdminSessionsService,
  revokeOtherAdminSessionsService,
} from "@/lib/admin-session-inventory-service.mjs";

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function repository() {
  return {
    async insertSession(input: { adminId: string; tokenHash: string; expiresAt: Date }) {
      const sql = getDb();
      await sql`
        INSERT INTO auth_sessions (admin_user_id, token_hash, expires_at)
        VALUES (${input.adminId}::uuid, ${input.tokenHash}, ${input.expiresAt.toISOString()}::timestamptz)
      `;
    },
    async findAdminSession(tokenHash: string): Promise<{
      id: string;
      full_name: string;
      email: string;
      role: string;
      status: string;
      expires_at: string | Date;
    } | null> {
      const sql = getDb();
      const rows = await sql`
        SELECT a.id, a.full_name, a.email, a.role, a.status, s.expires_at
        FROM auth_sessions s
        INNER JOIN admin_users a ON a.id = s.admin_user_id
        WHERE s.token_hash = ${tokenHash}
          AND s.expires_at > NOW()
        LIMIT 1
      `;
      const row = rows[0];
      if (!row) return null;
      return {
        id: String(row.id),
        full_name: String(row.full_name),
        email: String(row.email),
        role: String(row.role),
        status: String(row.status),
        expires_at: row.expires_at as string | Date,
      };
    },
    async deleteAdminSession(tokenHash: string) {
      const sql = getDb();
      await sql`DELETE FROM auth_sessions WHERE token_hash = ${tokenHash} AND admin_user_id IS NOT NULL`;
    },
    async listAdminSessions(input: { adminId: string; currentTokenHash: string }) {
      const sql = getDb();
      const rows = await sql`
        SELECT id, created_at, expires_at, (token_hash = ${input.currentTokenHash}) AS is_current
        FROM auth_sessions
        WHERE admin_user_id = ${input.adminId}::uuid
          AND expires_at > NOW()
        ORDER BY is_current DESC, created_at DESC
        LIMIT 50
      `;
      return rows.map((row) => ({
        id: String(row.id),
        created_at: row.created_at as string | Date,
        expires_at: row.expires_at as string | Date,
        is_current: row.is_current === true,
      }));
    },
    async revokeOtherAdminSessions(input: { adminId: string; currentTokenHash: string }) {
      const sql = getDb();
      const rows = await sql`
        DELETE FROM auth_sessions
        WHERE admin_user_id = ${input.adminId}::uuid
          AND token_hash <> ${input.currentTokenHash}
        RETURNING id
      `;
      return rows.length;
    },
  };
}

export async function createAdminSession(adminId: string) {
  const store = await cookies();
  await createAdminSessionService({
    adminId,
    repository: repository(),
    cookieStore: store,
    createToken: () => randomBytes(32).toString("base64url"),
    hashToken: digest,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function getCurrentAdmin() {
  const store = await cookies();
  return getCurrentAdminService({
    token: store.get("beulahairs_admin_session")?.value,
    repository: repository(),
    hashToken: digest,
  });
}

export async function destroyAdminSession() {
  const store = await cookies();
  await destroyAdminSessionService({
    token: store.get("beulahairs_admin_session")?.value,
    repository: repository(),
    cookieStore: store,
    hashToken: digest,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function listCurrentAdminSessions(adminId: string) {
  const store = await cookies();
  const token = store.get("beulahairs_admin_session")?.value;
  return listAdminSessionsService({
    adminId,
    currentTokenHash: token ? digest(token) : null,
    repository: repository(),
  });
}

export async function revokeOtherCurrentAdminSessions(adminId: string) {
  const store = await cookies();
  const token = store.get("beulahairs_admin_session")?.value;
  return revokeOtherAdminSessionsService({
    adminId,
    currentTokenHash: token ? digest(token) : null,
    repository: repository(),
  });
}
