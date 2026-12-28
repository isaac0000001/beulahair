# Beulahairs Enterprise Programme — Zero-Budget Delivery Plan

**Primary market:** Spain and Europe  
**Primary site:** https://beulahair.vercel.app  
**Budget constraint:** €0 / ₦0 additional spend. No paid upgrades, subscriptions, add-ons, domains, or services may be purchased without separate approval.

## Delivery rules

1. Preserve the existing production storefront and customer data.
2. Work in feature branches and pull requests; do not bypass review or release checks.
3. Use existing GitHub, Vercel, and Neon entitlements plus free/open-source tooling.
4. Never expose credentials in source control, logs, issues, or chat. Do not request secrets in chat.
5. Do not run production database migrations, enable live payments, change shipping availability, or promote a deployment until the relevant checks and backups are verified.
6. Record free-tier limitations honestly. A zero-budget target cannot promise paid-tier WAF features, independent penetration testing, guaranteed uptime, or unlimited email/payment capacity.

## Phase 1 — Foundation, security, and delivery controls

- [ ] Inventory the production deployment, branches, environment-variable names, migrations, and existing workflows without reading secret values.
- [ ] Establish branch protection / rulesets and required CI checks where the repository plan permits.
- [ ] Consolidate the in-flight localization, security, SEO, and storefront work into a reviewed release sequence; avoid duplicate or conflicting changes.
- [ ] Verify Node.js, Next.js, React, TypeScript, lockfile, build, lint, tests, and dependency-audit status.
- [ ] Review authentication, MFA recovery, roles, session revocation, origin/CSRF checks, rate limits, security headers, and audit trails.
- [ ] Verify scheduled cleanup workflow configuration and its repository secret name without exposing its value.
- [ ] Document backup/restore procedure and test database migrations on an isolated Neon branch first.

**Release gates:** successful CI; restorable backup; migrations reviewed and tested; admin MFA recovery tested; auth and webhook tests pass; no unresolved critical/high security findings. Paid-tier security controls remain explicitly out of scope at €0.

## Phase 2 — Commerce reliability

- [ ] Verify catalogue, stock reservation, order state transitions, cancellation, refunds, and idempotency.
- [ ] Keep payments fail-closed until Stripe credentials, webhook signing, reconciliation, and end-to-end tests are configured.
- [ ] Validate price/currency calculations in EUR and server-side totals.
- [ ] Add operational order and inventory exception handling without claiming unimplemented capabilities.
- [ ] Keep delivery limited to the currently configured Spain service area until shipping providers, rates, returns, and tax treatment are verified for each additional country.

## Phase 3 — Administration and operations

- [ ] Review admin dashboard permissions and least-privilege roles.
- [ ] Add/verify product, inventory, order, customer-support, content, SEO, and audit workflows.
- [ ] Ensure destructive actions require confirmation and are logged.
- [ ] Provide exportable operational reports using existing database and application capabilities.

## Phase 4 — AI assistance (free-first)

- [ ] Build deterministic, rules-based helpers first (SEO checks, content validation, stock alerts, support macros).
- [ ] Keep AI provider integrations optional and disabled unless a genuinely free quota is available and configured by the owner.
- [ ] Require human review for generated product claims, pricing, stock, delivery, legal, and customer-facing promises.
- [ ] Never add a paid AI API dependency under this zero-budget authorisation.

## Phase 5 — Spain and Europe readiness

- [ ] Make Spain the lead market; retain the existing seven-language capability (EN, ES, FR, DE, IT, PT, NL) only where translations are complete and accurate.
- [ ] Audit localized titles, descriptions, canonical URLs, hreflang, structured data, sitemap, robots, product feeds, and internal links.
- [ ] Keep EUR as the storefront currency unless the business explicitly configures another currency.
- [ ] Verify VAT, consumer withdrawal/returns, legal guarantee, privacy, cookies/consent, accessibility, shipping, and customer-service obligations country by country before enabling a market.
- [ ] Do not represent the shop as shipping throughout Europe until checkout and fulfilment support each destination.

## Phase 6 — Verification and continuous improvement

- [ ] Run functional, integration, accessibility, security, SEO, and performance checks using free tooling.
- [ ] Set realistic, measured service objectives; do not advertise 99.9% uptime without monitoring and an appropriate service commitment.
- [ ] Add free-tier monitoring/alerts where available and document manual incident response.
- [ ] Test backup restoration, rollback, payment failure recovery, and order reconciliation.
- [ ] Publish a release-readiness report with passed checks, known risks, free-tier constraints, and owner actions.

## Known blockers to clear before production release

- Production currently serves a commit older than the newer localization/security/SEO feature-branch work; the newer work must be reviewed and released through a controlled sequence.
- The repository's default-branch package manifest currently reports Next.js 15.5.31 / React 19.1.10; a newer Next.js 16 upgrade exists in the project workstream and must be validated before adoption.
- Gmail OAuth client ID, client secret, and refresh token need to be configured by the owner directly in the provider console and Vercel; never paste them into chat.
- Stripe live credentials and verified webhook setup are not present; payments must remain disabled until verified.
- Neon migrations 013–021 and their exact target-branch state must be reconciled before any production migration.
- The scheduled stock cleanup workflow needs its GitHub Actions `CRON_SECRET` repository secret to match the Vercel secret; verify workflow execution without displaying either value.
- Spain-only checkout is the current shipping boundary; Europe-wide fulfilment is not yet established.
- Vercel's current free-plan firewall does not provide every advanced managed blocking feature; log-only rules must not be described as active blocking.

## Progress log

- 2026-12-28: Confirmed the Vercel project and `beulahair.vercel.app` domain are present and the domain is verified.
- 2026-12-28: Confirmed the latest production deployment is on `main` at commit `0c037ea`; a Spain/Europe SEO preview exists at commit `fad4282`.
- 2026-12-28: Confirmed a GitHub Actions quality-check run for the latest `main` commit completed successfully. This does not yet prove the scheduled cleanup workflow is running.
- 2026-12-28: Confirmed the Vercel project has a configured `CRON_SECRET` entry without retrieving its value. The matching GitHub Actions secret and scheduled execution still need verification.
- 2026-12-28: No production database migrations, payment activation, or deployment promotion were performed as part of this audit.

- 2026-12-28: Read-only inspection of the live Neon production branch confirmed migrations 010, 013 and 014 schema features are present. Migrations 015–021 are not present in the inspected production schema; do not deploy code that depends on them yet.
- 2026-12-28: The available manual snapshot was created at 07:12 UTC, before the latest production branch update around 10:10 UTC. It is not a current recovery point. The existing staging branch also predates current production. No migration or production write was performed.
- 2026-12-28: Added `docs/operations/production-migration-audit-2026-12-28.md` to PR #19 with the observed schema matrix, snapshot age, and safe staging/release sequence.

- 2026-12-28: Added a version-controlled Vercel ignore command in `vercel.json` so documentation-only commits can skip unnecessary builds and help conserve the free deployment allowance. The first commit containing this configuration still needs a deployment check; no production deployment was initiated manually.

- 2026-12-28: GitHub Actions run `52274233565` completed successfully on PR #19: dependency installation, tests (when defined), TypeScript check, and Next.js build all passed.
- 2026-12-28: Inspected the Vercel preview build for the commit that introduced `vercel.json`. The ignore command executed, but that same commit changed the Vercel configuration and therefore correctly proceeded to build; this does not yet prove that a subsequent docs-only commit is skipped. No claim of verified build suppression is made.
- 2026-12-28: Vercel preview logs show the deployment selected Node.js 26.x because `package.json` declares `>=20.9.0`, overriding the dashboard's Node 22.x setting. GitHub Actions currently tests on Node 22. Align the package engine before the next application release and verify the resulting deployment runtime.
- 2026-12-28: Production deployment remains on `main` at `0c037ea`; no release PR has been merged and no production migration or payment activation has occurred.

- 2026-12-28: Opened PR #20 (`ops/align-production-node-22`) to pin the production Node engine to `22.x`, matching the Vercel project setting and CI. The PR is awaiting GitHub Actions verification; Vercel preview creation is currently blocked by the account's deployment rate limit (retry window reported as 24 hours). No upgrade or paid usage was initiated.
