# Administrator authentication review

Review date: 2026-12-27
Reviewed branch: `beulahairs-next16-upgrade-dec-2026`
Scope: static source review of administrator and customer session handling, administrator login, authorization checks, and database session schema.

## Current controls observed

- Administrator passwords are verified using the application's scrypt password-hash format.
- Administrator login uses database-backed rate limits keyed by hashed IP and email buckets.
- Administrator session tokens are generated from 32 random bytes. Only SHA-256 token hashes are stored in `auth_sessions`.
- Administrator session cookies are HttpOnly, SameSite=Lax, path-wide, and Secure in production.
- Administrator sessions have an eight-day absolute expiry.
- Session lookup checks that the administrator account remains active.
- Logout deletes the current administrator session record and expires the browser cookie.
- The session table enforces that each row belongs to exactly one customer or administrator.
- Operational administrator API routes reviewed use `getCurrentAdmin`; administrator creation is restricted to the owner role.
- Unsafe API mutations are subject to same-origin Origin and Fetch Metadata checks in `src/proxy.ts`, except the Stripe webhook and stock-release cron endpoints, which use their own authentication.

## Gaps and limitations

- Administrator login currently uses password-only authentication. No MFA enrollment, challenge, recovery-code, or enforcement flow was found.
- Administrator session inventory and revoke-other-sessions APIs have now been added, with an administrator dashboard Security tab.
- Session rows do not currently record last activity, device/user-agent metadata, or an issuance IP. The eight-day expiry is absolute, not an idle timeout.
- The current session lookup does not rotate the session token or extend expiry during use.
- The client-address helper trusts platform/proxy headers. Its exact trust boundary must be verified against the deployed Vercel ingress behavior before changing header precedence or using the value for security decisions.
- No dedicated automated test suite was found in the repository tree during this review. Existing CI checks pass, but a successful build and CodeQL scan do not replace runtime authorization, CSRF, or session tests.
- Static inspection does not establish that every authorization boundary has been tested against a live database and deployed runtime.

## Safe implementation sequence

1. Add automated tests for session lookup, suspended-admin rejection, owner-only administrator management, logout revocation, and cross-origin mutation rejection.
2. Introduce MFA as an opt-in enrollment flow first. Use TOTP secrets encrypted at rest with a dedicated, independently generated key held in the deployment secret store. Do not store plaintext TOTP secrets or derive encryption keys from the database URL or public configuration.
3. Provide one-time recovery codes stored only as salted/hashed verifiers, with single-use transactional consumption and a documented recovery process.
4. Add a staged MFA enforcement policy. Do not force-enable it for existing administrators until enrollment and recovery have been tested and the owner has confirmed readiness.
5. Add session inventory and owner/admin-appropriate revocation controls. Preserve the current session until a replacement session is confirmed, to avoid accidental lockout.
6. Add last-activity tracking and a configurable idle timeout only after evaluating the database write overhead and user experience.
7. Verify Vercel's trusted client-IP header behavior with authoritative platform documentation and deployed request observations before changing `getClientAddress`.
8. Run migrations only after a restorable backup and staging verification. Never apply these changes directly to production as part of this review.

## Deployment status

This review is documentation only. It does not change authentication behavior, session expiry, administrator roles, payment behavior, customer accounts, inventory, database schema, or production deployment. No migration was executed.


## Automated security test baseline

- Added a dependency-free Node.js test suite at `test/csrf-policy.test.mjs`.
- Extracted the existing mutation-origin decision logic into `src/lib/csrf-policy.mjs`; the Next.js proxy delegates to this helper, preserving the existing rejection messages and the two server-to-server exceptions.
- Nine test cases cover same-origin mutations, safe methods, cross-site Fetch Metadata, missing/malformed/mismatched origins, scheme/port mismatches, the Stripe webhook exception, and the stock-release cron exception.
- Added `npm test` and made both active quality workflows run it before dependency audit, TypeScript, and production build.
- Verified on commit `c5428a415f686df343cd73ab12b36a7b0a1c9b39`: the quality gate, quality checks, and CodeQL workflows all completed successfully.
- Scope limitation: these tests exercise the extracted CSRF policy helper, not full Next.js proxy integration or database-backed administrator session behaviour. Admin session and role authorization tests remain outstanding.


## Administrator authorization policy tests

- Added `src/lib/admin-auth-policy.mjs` as the shared pure policy used by administrator session lookup and owner-only administrator management.
- `getCurrentAdmin` now checks the returned administrator status and expiry through `isAdminSessionUsable`; the SQL query still excludes expired sessions using the database clock, and suspended accounts are rejected by the shared policy.
- The administrator-management route now calls `canManageAdministrators`, preserving owner-only access.
- Added five tests for active/unexpired sessions, suspended administrators, expired sessions, invalid expiry/status, and owner-only management.
- The combined CSRF, administrator policy, and administrator session-service suite now has 21 tests.
- On code commit `76aa78edb1a721fd6647715acb08139ea8c27f91`, the quality gate (tests, dependency audit, TypeScript, production build) and quality checks completed successfully. CodeQL was still running at the last status check.
- These are policy-level tests. Database-backed session creation, logout revocation, and route-level authorization integration tests remain outstanding; no claim is made that those flows are fully tested.


## Administrator session lifecycle service

- Extracted session creation, lookup, and logout orchestration into `src/lib/admin-session-service.mjs`; the production TypeScript module supplies the existing Neon SQL repository, Node cryptographic token/hash functions, and Next.js cookie store.
- The service preserves the existing eight-day absolute session lifetime, SHA-256-only database token storage, HttpOnly/SameSite=Lax cookie, Secure in production, active-admin requirement, database-side expiry filter, and logout deletion of the current administrator session.
- Database access remains lazy: a missing cookie does not trigger a database query, and logout without a cookie still expires the browser cookie without attempting a database delete.
- Added seven service-contract tests using a fake repository and cookie store: session insert/hash/cookie properties, insert failure behaviour, hashed lookup and public-field filtering, absent-cookie short-circuit, suspended/expired rejection, logout revocation and cookie expiry, and logout without a token.
- The suite contains 21 tests. GitHub Actions reported all 21 tests passing, dependency audit with zero vulnerabilities, and TypeScript passing on commit `1d4dece7522a39a9bf9525789464d9a20dc8f754`; CodeQL also passed. The separate quality-gate workflow was still pending at the last status check.
- Scope limitation: the session-service tests use a fake repository. They do not connect to a live Neon database or exercise deployed HTTP routes. Real database integration tests remain outstanding.


## Route authorization gate tests

- Added `src/lib/admin-route-authorization.mjs` as a small, dependency-injected gate for administrator route authorization.
- The administrator-management route now uses the shared gate with the explicit `owner` policy before querying or inserting administrator records.
- Automated tests cover unauthenticated requests, ordinary administrator access, owner-only denial, owner approval, unsupported-policy fail-closed behaviour, and session lookup failures.
- These are authorization-gate unit tests. They do not invoke Next.js route handlers, connect to Neon, or prove database permissions; route-level HTTP and database integration tests remain outstanding.


## Administrator session inventory and revocation

- Added authenticated `GET /api/admin/sessions` to list up to 50 unexpired sessions belonging only to the currently authenticated administrator. The response contains the session ID, creation time, expiry time, and a current-session indicator; it never returns raw tokens or token hashes.
- Added authenticated `DELETE /api/admin/sessions` to revoke all other sessions belonging to that same administrator while preserving the current session. The database delete is constrained by both the authenticated administrator ID and the current session's token hash.
- Reused the existing `auth_sessions` schema; no migration or production database change is required.
- Extracted the inventory/revocation orchestration into a dependency-injected service and added four unit tests for scoped listing, missing-auth short-circuiting, scoped revocation, and missing-auth revocation prevention.
- The session policy suite now contains 25 tests (9 CSRF, 5 administrator policy, 7 session lifecycle, and 4 session inventory/revocation tests).
- GitHub Actions run `52101666874` for commit `b2610d7bbaccdfeffc9cb93ec1f1df01134e7250` completed successfully: policy tests, dependency audit, TypeScript check, and Next.js production build all passed.
- Limitations: tests use injected fake repositories; they do not prove live Neon database behaviour or deployed HTTP route behaviour. No session inventory UI, last-activity tracking, device/IP metadata, MFA, or production rollout has been added.


- The administrator dashboard now includes a Security tab for all authenticated administrator roles. It shows the current session and other active sessions with creation and expiry timestamps, offers a refresh action, and confirms before revoking other sessions. It intentionally does not imply device/IP identification because those fields are not collected.
- On dashboard commit `ef7cfd26e986936300e150c2ea9df5d26dd61c41`, GitHub Quality Checks and the quality gate completed successfully, including tests, dependency audit, TypeScript and production build. CodeQL analysis was still running at the last check.


## PostgreSQL-backed administrator security integration tests

- Added `test/admin-auth-postgres.integration.test.mjs` using a dedicated PostgreSQL 16 service in both CI quality workflows.
- The test creates an isolated temporary schema and minimal production-shaped administrator, customer, and session tables. It applies migration 019 twice to verify repeatability; it does not touch any deployed database.
- Seven database-backed cases cover administrator session insert/lookup by token hash, suspended and expired session rejection conditions, admin-only logout deletion (without deleting customer sessions), revoking other sessions while preserving the current session and other administrators, owner uniqueness and one-owner-per-session constraints, one-time recovery-code consumption, and the MFA challenge attempt ceiling.
- Added `pg` as a development-only dependency. CI sets `TEST_DATABASE_URL` to its ephemeral PostgreSQL service; local runs without that variable skip only the PostgreSQL integration group.
- Verified on commit `03c008ddb2e06a06230752a1dc27d781387aebc9`: the policy and PostgreSQL integration tests, dependency audit, TypeScript check, Next.js production build, and CodeQL all passed.
- Scope: these tests execute real PostgreSQL statements and migration 019 against an isolated test schema. They do not yet run the deployed Neon adapter or Next.js HTTP route handlers end-to-end. Production migrations remain unapplied.
