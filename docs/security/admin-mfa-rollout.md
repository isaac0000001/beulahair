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

The initial schema, TOTP cryptographic primitives, replay-protection schema, and a single-statement TOTP login completion operation are staged in the development branch. `src/lib/admin-mfa-login.ts` verifies the challenge is live and belongs to an active MFA-enabled administrator, advances the accepted TOTP counter, consumes the challenge, and inserts the eight-day session in one PostgreSQL statement. If any prerequisite fails, no session is returned; a failed insert rolls back the statement. The companion failure helper increments attempts only for live challenges below the five-attempt ceiling. A PostgreSQL concurrency test now exercises competing requests and verifies exactly one session is issued.

The migrations are not applied to any production database. The atomic operation is not yet wired into administrator sign-in: password login remains unchanged. Challenge issuance/cookie handling, the verification route, MFA enrolment and recovery routes, UI, and end-to-end route tests remain outstanding. Do not enable MFA or claim it is active until those pieces are implemented, tested, and deployed with `ADMIN_MFA_ENCRYPTION_KEY` configured.
