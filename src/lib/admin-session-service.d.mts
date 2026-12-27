type AdminSessionCookieOptions = {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  expires: Date;
};

type CookieStore = {
  set(name: string, value: string, options: AdminSessionCookieOptions): void;
};

type AdminSessionRepository = {
  insertSession(input: { adminId: string; tokenHash: string; expiresAt: Date }): Promise<void>;
  findAdminSession(tokenHash: string): Promise<{
    id: string;
    full_name: string;
    email: string;
    role: string;
    status: string;
    expires_at: string | Date;
  } | null>;
  deleteAdminSession(tokenHash: string): Promise<void>;
};

export function createAdminSessionService(input: {
  adminId: string;
  repository: AdminSessionRepository;
  cookieStore: CookieStore;
  createToken: () => string;
  hashToken: (token: string) => string;
  now?: () => number;
  secure?: boolean;
}): Promise<void>;

export function getCurrentAdminService(input: {
  token: string | undefined;
  repository: AdminSessionRepository;
  hashToken: (token: string) => string;
  now?: () => number;
}): Promise<{ id: string; full_name: string; email: string; role: string } | null>;

export function destroyAdminSessionService(input: {
  token: string | undefined;
  repository: AdminSessionRepository;
  cookieStore: CookieStore;
  hashToken: (token: string) => string;
  secure?: boolean;
  now?: () => number;
}): Promise<void>;
