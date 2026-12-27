/**
 * Shared administrator authorization policy.
 * Keep this pure so the exact rules used by request handlers are testable.
 */
export function isAdminSessionUsable(status, expiresAt, now = Date.now()) {
  if (status !== "active") return false;
  const expiry = expiresAt instanceof Date ? expiresAt.getTime() : Date.parse(String(expiresAt));
  return Number.isFinite(expiry) && expiry > now;
}

export function canManageAdministrators(role) {
  return role === "owner";
}
