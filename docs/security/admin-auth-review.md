# Beulahairs administrator security status

Review date: 2026-12-27
Branch: `beulahairs-next16-upgrade-dec-2026`

## Current administrator controls

- Passwords are verified using the application's scrypt password-hash format.
- Administrator login is rate-limited using hashed IP and email buckets.
- Session tokens are generated from 32 random bytes. Only SHA-256 token hashes are stored in `auth_sessions`.
- Session cookies are HttpOnly, SameSite=Lax, path-wide, and Secure in production.
- Administrator sessions have an eight-day absolute expiry.
- Session lookup requires an unexpired session and an active administrator account.
- Logout deletes the current administrator's session record and expires its browser cookie.
- Owner-only administrator management is enforced by a shared fail-closed authorization policy.
- First-owner bootstrap now uses a PostgreSQL transaction-scoped advisory lock and an atomic empty-table check/insert in one statement, preventing concurrent requests from both claiming the initial owner slot. This source change still requires the CI suite and a deployed integration test.
- The administrator dashboard has a Security tab for reviewing the current administrator's active sessions and revoking other sessions while preserving the current one.
- Session inventory returns timestamps and a current-session indicator only. The application does not collect or display device fingerprints, user-agent details, or session IP addresses.
- Unsafe API mutations are checked for same-origin Origin and Fetch Metadata. Stripe webhook and stock-release cron exceptions rely on their own authentication mechanisms.

## Automated validation

The dependency-free Node.js policy/service tests cover CSRF policy, administrator session policy, owner authorization, session lifecycle, and session inventory/revocation.

A PostgreSQL 16 integration test suite runs in both active quality workflows using an isolated temporary schema. It applies migration 019 twice and checks:

- Administrator session insertion and lookup by token hash.
- Suspended-account and expired-session rejection conditions.
- Logout deletion scoped to administrator sessions.
- Revocation of other sessions without affecting the current session or another administrator.
- Single-owner and one-owner-per-session database constraints.
- Atomic one-time recovery-code consumption.
- The MFA challenge attempt ceiling.

The integration suite does not use the production database. Local runs without `TEST_DATABASE_URL` skip the PostgreSQL integration group.

Latest fully verified development commit: `cd963e23c85db5e641c027feeb5ae7b0cf1df736` (27 December 2026). GitHub Quality Checks, the quality gate, dependency audit, security policy tests, TypeScript, Next.js production build, and CodeQL all passed for this exact commit. Its Vercel preview deployment is READY. This verifies the source build and automated checks, not production runtime behaviour.

## MFA foundation and rollout status

- Migration `019_admin_mfa_foundation.sql` adds encrypted-secret fields, recovery-code storage, and short-lived login challenge storage.
- TOTP and recovery-code cryptographic primitives are implemented and unit-tested.
- TOTP secrets use AES-256-GCM and require a dedicated 32-byte `ADMIN_MFA_ENCRYPTION_KEY` held only in server-side deployment configuration.
- Recovery codes are high-entropy random values; only their SHA-256 hashes are stored.
- MFA enrollment, password reauthentication, TOTP login challenge, one-time recovery codes, replay protection, attempt limits, and atomic session creation are now implemented on the development branch.
- MFA is opt-in per administrator; existing password-only administrators are not silently forced into MFA. Enrolled accounts fail closed if required migrations or the dedicated encryption key are unavailable.
- Migrations 019, 020 and 021 have been tested in isolated CI schemas but have not been applied to production. The presence and secure backup of `ADMIN_MFA_ENCRYPTION_KEY` in the intended deployment environment still require verification.
- Do not enroll production administrators or enforce MFA globally until migrations, secret configuration/backup, a tested break-glass recovery procedure, and deployed end-to-end scenarios are complete.

## Remaining security work

1. Complete deployed end-to-end tests for the actual Next.js administrator routes and Neon adapter, including MFA enrollment, TOTP, recovery, expiry, lockout, replay, suspended accounts, and session revocation.
2. Verify the dedicated MFA encryption key is configured and backed up securely in the intended Vercel environment; design and test owner break-glass and MFA reset procedures before global enforcement.
3. Apply migrations 019–021 only after a verified database backup and schema review; confirm prerequisite migrations and the exact target database first.
4. Add administrator session last-activity tracking only after evaluating database write overhead and idle-timeout behaviour.
5. Verify Vercel's trusted client-IP header behaviour before changing proxy-header precedence or relying on IP metadata for security decisions.
6. Configure repository branch protection and required CI checks before production merges.

## Production boundaries

No production deployment or database migration was performed as part of this review. No production checkout, payment, customer-account, inventory, or administrator-login behaviour was intentionally changed. Do not treat successful CI checks as proof of deployed production security or regulatory certification.
