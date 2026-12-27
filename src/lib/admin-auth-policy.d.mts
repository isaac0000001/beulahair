export function isAdminSessionUsable(
  status: string,
  expiresAt: string | Date,
  now?: number,
): boolean;

export function canManageAdministrators(role: string | null | undefined): boolean;
