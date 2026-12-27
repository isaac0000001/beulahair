export function listAdminSessionsService(input: {
  adminId: string | null | undefined;
  currentTokenHash: string | null | undefined;
  repository: {
    listAdminSessions(input: {
      adminId: string;
      currentTokenHash: string;
    }): Promise<Array<{
      id: string;
      created_at: string | Date;
      expires_at: string | Date;
      is_current: boolean;
    }>>;
  };
}): Promise<Array<{
  id: string;
  created_at: string | Date;
  expires_at: string | Date;
  is_current: boolean;
}>>;

export function revokeOtherAdminSessionsService(input: {
  adminId: string | null | undefined;
  currentTokenHash: string | null | undefined;
  repository: {
    revokeOtherAdminSessions(input: {
      adminId: string;
      currentTokenHash: string;
    }): Promise<number>;
  };
}): Promise<number>;
