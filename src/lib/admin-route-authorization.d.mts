type AdminIdentity = { id: string; role: string; [key: string]: unknown };
type AuthorizationPolicy = "admin" | "owner";
export function getAuthorizedAdmin(input: {
  getCurrentAdmin: () => Promise<AdminIdentity | null>;
  policy?: AuthorizationPolicy;
}): Promise<AdminIdentity | null>;
