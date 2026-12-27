export async function listAdminSessionsService({ adminId, currentTokenHash, repository }) {
  if (!adminId || !currentTokenHash) return [];
  return repository.listAdminSessions({ adminId, currentTokenHash });
}

export async function revokeOtherAdminSessionsService({ adminId, currentTokenHash, repository }) {
  if (!adminId || !currentTokenHash) return 0;
  return repository.revokeOtherAdminSessions({ adminId, currentTokenHash });
}
