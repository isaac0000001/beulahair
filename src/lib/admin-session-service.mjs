import { isAdminSessionUsable } from "./admin-auth-policy.mjs";

const SESSION_DAYS = 8;
const COOKIE = "beulahairs_admin_session";

export async function createAdminSessionService({
  adminId,
  repository,
  cookieStore,
  createToken,
  hashToken,
  now = Date.now,
  secure = false,
}) {
  const token = createToken();
  const expiresAt = new Date(now() + SESSION_DAYS * 86400000);
  await repository.insertSession({
    adminId,
    tokenHash: hashToken(token),
    expiresAt,
  });
  cookieStore.set(COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getCurrentAdminService({
  token,
  repository,
  hashToken,
  now = Date.now,
}) {
  if (!token) return null;
  const admin = await repository.findAdminSession(hashToken(token));
  if (!admin || !isAdminSessionUsable(String(admin.status), admin.expires_at, now())) {
    return null;
  }
  const { status: _status, expires_at: _expiresAt, ...publicAdmin } = admin;
  return publicAdmin;
}

export async function destroyAdminSessionService({
  token,
  repository,
  cookieStore,
  hashToken,
  secure = false,
  now = Date.now,
}) {
  if (token) await repository.deleteAdminSession(hashToken(token));
  cookieStore.set(COOKIE, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}
