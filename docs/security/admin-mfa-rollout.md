# Administrator multi-factor authentication (MFA)

## Design

Beulahairs administrator MFA uses RFC 6238 TOTP (six digits, 30-second period, SHA-1) compatible with common authenticator applications. TOTP secrets are encrypted with AES-256-GCM before database storage. Recovery codes are random, one-time values; only SHA-256 hashes are stored. Login challenges are short-lived, single-use records and are separate from administrator sessions.

## Required server secret

Generate a dedicated 32-byte key, for example:

```sh
openssl rand -hex 32
```

Set the output as `ADMIN_MFA_ENCRYPTION_KEY` in the deployment platform's server-side environment variables for every environment that will use MFA. Do not prefix it with `NEXT_PUBLIC_`, commit it, paste it into source control, or reuse the database/password/JWT secret. Keep a secure backup: losing this key makes enrolled TOTP secrets undecryptable. Rotate it only with a planned re-encryption procedure.

## Rollout safety

- Existing administrator accounts remain password-only until an administrator explicitly enrols and confirms a TOTP code.
- Do not enforce MFA globally until all administrators have enrolled, recovery has been tested, the deployment secret is present in production, and a documented break-glass procedure exists.
- A missing or invalid encryption key must fail closed for MFA setup/verification; it must never silently downgrade an MFA-enabled account to password-only access.
- Recovery codes must be shown once at enrolment/regeneration and never retrievable later. Store only hashes and consume each code atomically.
- Login challenges should expire quickly, have a strict attempt ceiling, be single-use, and never create an admin session until a valid TOTP or unused recovery code is verified.
- Do not log passwords, TOTP codes, recovery codes, raw challenge tokens, or encrypted secret material.

## Current implementation status

The initial schema and cryptographic primitives are staged in the development branch. The migration is not applied to any database. Login integration, enrolment/recovery routes, UI, and runtime integration tests remain separate work and must pass CI before any production rollout.
