import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";

const COOKIE = "beulahairs_admin_session";
const SESSION_DAYS = 8;

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createAdminSession(adminId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  const sql = getDb();
  await sql`
    INSERT INTO auth_sessions (admin_user_id, token_hash, expires_at)
    VALUES (${adminId}::uuid, ${digest(token)}, ${expiresAt.toISOString()}::timestamptz)
  `;
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getCurrentAdmin() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  const sql = getDb();
  const rows = await sql`
    SELECT a.id, a.full_name, a.email, a.role
    FROM auth_sessions s
    INNER JOIN admin_users a ON a.id = s.admin_user_id
    WHERE s.token_hash = ${digest(token)}
      AND s.expires_at > NOW()
      AND a.status = 'active'
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function destroyAdminSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    const sql = getDb();
    await sql`DELETE FROM auth_sessions WHERE token_hash = ${digest(token)} AND admin_user_id IS NOT NULL`;
  }
  store.set(COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}
