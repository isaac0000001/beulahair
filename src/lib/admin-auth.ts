import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import {
  createAdminSessionService,
  destroyAdminSessionService,
  getCurrentAdminService,
} from "@/lib/admin-session-service.mjs";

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
    async findAdminSession(tokenHash: string) {
      const sql = getDb();
      const rows = await sql`
        SELECT a.id, a.full_name, a.email, a.role, a.status, s.expires_at
        FROM auth_sessions s
        INNER JOIN admin_users a ON a.id = s.admin_user_id
        WHERE s.token_hash = ${tokenHash}
          AND s.expires_at > NOW()
        LIMIT 1
      `;
      return rows[0] ?? null;
    },
    async deleteAdminSession(tokenHash: string) {
      const sql = getDb();
      await sql`DELETE FROM auth_sessions WHERE token_hash = ${tokenHash} AND admin_user_id IS NOT NULL`;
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
