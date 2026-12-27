import { canManageAdministrators } from "./admin-auth-policy.mjs";

/**
 * Resolve an administrator session and enforce the authorization policy
 * before a protected route performs any data access or mutation.
 */
export async function getAuthorizedAdmin({ getCurrentAdmin, policy = "admin" }) {
  const admin = await getCurrentAdmin();
  if (!admin) return null;

  if (policy === "owner" && !canManageAdministrators(admin.role)) return null;
  if (policy !== "admin" && policy !== "owner") return null;

  return admin;
}
