# Administrator multi-factor authentication (MFA)

## Design

Beulahairs administrator MFA uses RFC 6238 TOTP (six digits, 30-second period, SHA-1) compatible with common authenticator applications. TOTP secrets are encrypted with AES-256-GCM before database storage. Recovery codes are random, one-time values; only SHA-256 hashes are stored. Login challenges are short-lived, single-use records and are separate from administrator sessions.

## Replay protection and database concurrency

Migration 020 adds `admin_users.mfa_last_totp_step`. Once a TOTP code is validated cryptographically, the application must advance this counter with a conditional update:

```sql
UPDATE admin_users
SET mfa_last_totp_step = $matched_step
WHERE id = $admin_id
  AND status = 'active'
  AND (mfa_last_totp_step IS NULL OR mfa_last_totp_step < $matched_step)
RETURNING id;
```

Only a returned row means that the time step was accepted. PostgreSQL row locking makes concurrent requests for the same time step mutually exclusive. A later time step can be accepted; an already-used or older step cannot. The challenge must also be consumed atomically before a session is issued. Do not create the session based only on an application-side TOTP check.

The challenge table uses a bounded attempt counter. Failed verification should increment it with a conditional update (`attempts < 5`); successful verification should consume the challenge in the same atomic database operation that advances the TOTP counter and creates the session. If the chosen Neon driver path cannot guarantee a transaction, implement the success operation as a single PostgreSQL statement with data-modifying CTEs rather than separate HTTP queries.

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

The development branch now contains:

- Migrations 019–021 for encrypted/pending TOTP secret fields, recovery-code hashes, short-lived challenges, TOTP replay protection, and one challenge per administrator.
- TOTP generation/verification, AES-256-GCM secret encryption, and one-time recovery-code generation/hashing.
- Reauthenticated enrolment in `src/app/api/admin/mfa/enrol/route.ts`. The administrator must re-enter their password to start and confirm setup. Confirmation atomically enables the encrypted secret, seeds the accepted TOTP counter, and stores ten recovery-code hashes. Raw recovery codes are returned once.
- Password login that issues a five-minute HttpOnly challenge cookie instead of a session for MFA-enabled accounts.
- `src/app/api/admin/mfa/verify/route.ts` for TOTP or recovery-code verification. The challenge cookie is HttpOnly, SameSite=Strict, scoped to the verification endpoint, and is cleared after successful or exhausted verification.
- Atomic database operations in `src/lib/admin-mfa-login.ts`: TOTP acceptance advances the replay counter, consumes the challenge, and inserts the eight-day session in one statement; recovery login consumes the recovery code and challenge before inserting the session in one statement.
- Administrator Security-tab enrolment UI and a two-step login UI with recovery-code fallback.
- PostgreSQL integration tests for concurrent enrolment, challenge consumption, TOTP replay protection, and recovery-code use.

MFA enrolment is gated on the dedicated `ADMIN_MFA_ENCRYPTION_KEY` and migration 021's unique challenge index. An enrolled administrator is never silently downgraded to password-only sign-in if the key or challenge index is unavailable.

## Deployment and verification gates

- The code is committed only to the development branch. No production database migrations have been run and no production deployment has been made.
- Before deploying this code, apply migrations 019, 020, and 021 in order, after reviewing the production schema and taking a verified backup.
- Configure `ADMIN_MFA_ENCRYPTION_KEY` as a server-only deployment secret before enabling enrolment. Back it up securely; loss of the key makes stored TOTP secrets unusable.
- Verify the complete login, TOTP, recovery-code, expired-challenge, five-attempt lockout, suspended-account, and replay scenarios in a production-like environment.
- Recovery codes are shown once only. There is currently no self-service MFA disable/reset or owner break-glass workflow. Do not force MFA for every administrator until those operational recovery paths are designed, reviewed, and tested.
- CI for the current development commit must pass before treating this work as verified. Automated PostgreSQL integration tests are not a substitute for deployed end-to-end testing.
- Do not enable MFA on any production administrator until migrations, environment secret, backups, recovery procedure, and deployment verification are all complete.
