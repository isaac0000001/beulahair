# Beulahairs production readiness — current audit

Audit date: 27 December 2026
Repository: `isaac0000001/beulahair`
Working branch: `beulahairs-next16-upgrade-dec-2026`
Production branch: `google-merchant-feed-dec-2026`

This document supersedes the earlier audit below, which described an obsolete Spain-only / Worldpay implementation. It is a source and release-readiness assessment, not a penetration test, legal opinion, or certification.

## Current product decisions

- Target customers: European markets broadly; do not describe the business as Spain-only.
- Storefront languages: English, Spanish, French, German, Italian, Portuguese and Dutch.
- Customer-facing currency: EUR.
- Payment integration: Stripe is the sole payment provider in the current implementation. Any payment methods shown within Stripe Checkout depend on actual Stripe account eligibility and activation.
- The legal entity's incorporation country and Stripe eligibility must be confirmed against genuine company records. Do not assume a Spanish company or misstate the business location.
- Delivery: current checkout still accepts Spain delivery addresses only. Do not advertise delivery throughout Europe until destination countries, carrier coverage, costs, tax handling and fulfilment have been verified.
- Preserve existing checkout, payments, customer accounts, inventory and administrator authorization unless the owner explicitly approves a behavioural change.

## Verified repository and deployment facts

- The active development branch is `beulahairs-next16-upgrade-dec-2026`; recent work has been committed there.
- The production deployment remains on `google-merchant-feed-dec-2026`. No production deployment or production database migration has been performed by this work.
- The development branch uses Next.js 16.5.2, React 19.3.1 and Node.js 22.
- GitHub Quality Checks, Quality Gate and CodeQL all passed for the latest verified development commit `cd963e23c85db5e641c027feeb5ae7b0cf1df736` (27 December 2026), including dependency audit, security policy tests, TypeScript and production build.
- A Vercel preview for that exact commit is READY at `https://beulahair-3hzah1ya5-isaaciwayemi-3794.vercel.app`. This is a preview deployment, not production. Preview access may be subject to the project's Vercel SSO protection.
- Stripe secrets are not configured in the Vercel environment. Stripe checkout is therefore not confirmed as operational or live.
- Database migrations 015–021 have not been confirmed as applied to the intended target database. In particular, do not deploy application code that depends on new password-reset, newsletter, Stripe webhook lease, localized SEO, or MFA schema until the correct database has been backed up, migrated in order and verified.

## Work included on the development branch

- European market positioning and seven-language public SEO metadata.
- Seven-language product translation and localized SEO fields across admin product APIs, the admin editor, AI SEO generation and product detail metadata.
- Localized product image alt text on product pages.
- Stripe webhook processing leases to reduce concurrent duplicate processing and allow recovery after an abandoned processing attempt.
- Registration payload-size enforcement and IP rate limiting for verification-email resend requests.
- Updated migration instructions for localized product SEO and webhook processing leases.
- Corrected migration backfill expressions so generated English SEO titles stay within the database column length.
- Administrator MFA implementation: opt-in enrolment with password reauthentication, encrypted TOTP secrets, short-lived single-use login challenges, replay protection, one-time recovery codes, atomic session issuance and a bounded attempt count. This is development-branch code; it is not yet enabled or verified in production.
- Administrator API source review: ordinary admin endpoints use server-side session checks; administrator account management is owner-only; login, bootstrap, password reset and logout use their dedicated authentication flows.
- Hardened first-owner bootstrap against concurrent claims using a PostgreSQL transaction-scoped advisory lock and a single atomic empty-table check/insert. CI and deployed concurrency testing for this latest change are still pending.
- Added the supplied TikTok, Instagram and Facebook links to the homepage footer; this change is in the preview branch only.

These are source-code changes. They are not evidence that the corresponding database migrations, payment account, email delivery, preview deployment or customer journeys are live and working.

## Repository governance

- GitHub reports `protected: false` for every listed repository branch, including `main` and `google-merchant-feed-dec-2026`; the repository rulesets endpoint currently returns an empty list. No branch protection or repository ruleset is therefore verified as active.
- Enable protection for `main` and the production branch before any production merge: require pull requests, at least one independent approval where practical, dismissal of stale approvals, required successful quality/security checks, and block force pushes and branch deletion. Keep emergency bypass limited to named administrators and document its use.
- The connected GitHub integration cannot read the detailed branch-protection endpoint (403), so verify the saved settings directly in GitHub after configuration. Do not treat this source-level review as proof of repository governance.

## Database release prerequisites

Before deploying code that reads or writes the new fields:

1. Identify the exact Neon database used by the intended Vercel environment.
2. Take and verify a restorable backup or restore point.
3. Confirm the earlier prerequisite migrations (including 010, 013, 014, 015 and 016 as applicable) have been applied.
4. Apply migration 017 for Stripe webhook processing leases.
5. Apply migration 018 for localized product SEO.
6. Verify the required columns, constraints and indexes using the SQL checks in `docs/operations/product-translations-migration.md` and `docs/security/hardening-baseline.md`.
7. Run product create, read, update and storefront metadata checks against a staging database before any production migration.

Never apply migrations to production merely because the source branch contains the SQL file.

## Remaining release blockers

### Deployment and verification
- Resolve the Vercel deployment/build-rate limit or obtain the owner's approval for a plan change. Do not change the plan without approval.
- Obtain a successful preview deployment of the exact release commit and perform browser/API smoke tests on it. The current development preview is READY, but full end-to-end acceptance is not yet complete.
- Re-run and confirm GitHub Quality Checks, Quality Gate, dependency audit, TypeScript build and CodeQL for any later release commit.
- Run automated and manual end-to-end tests for registration, login, admin product CRUD, cart, checkout, Stripe test payments, webhook retries, stock reservations, order status, appointments and all seven locale routes.
- Verify the sitemap, canonical URLs, hreflang alternates, robots rules and product structured data on the preview.

### Security and operations
- MFA code is implemented on the development branch, but production rollout remains blocked on migrations 019–021, secure encryption-key configuration/backup, tested recovery and deployed end-to-end verification. Do not claim production MFA protection.
- Complete the route-by-route authorization and input-validation review and test it against the deployed preview; the current source-level pass found server-side session checks on operational admin routes and owner-only administrator management.
- Test CSRF protections across state-changing routes and confirm Stripe webhook delivery is unaffected.
- Verify database-backed rate limiting prerequisites and cleanup.
- Confirm GitHub secret scanning, push protection, Dependabot settings and private vulnerability reporting in repository settings.
- Add operational monitoring and alerting, and test backup restoration and incident response.
- Obtain an independent security assessment before making audit or certification claims.

### Payments and legal readiness
- Confirm Stripe has approved the actual registered entity and country for the intended ecommerce use.
- Configure test and live secrets only in the correct hosting environments, never in source control or chat.
- Register the Stripe webhook on the verified active host and test signature verification, idempotency, retries, amount/currency matching and order transitions.
- Review tax, VAT, consumer rights, returns, privacy, SCA/3DS and accounting obligations for the company's incorporation jurisdiction and each intended customer market with qualified advisers.
- Do not claim European-wide shipping or payment availability without verified operational evidence.

## Release policy

- Keep the work on the existing development branch until review and testing are complete. The latest social-link and documentation commits remain on this branch.
- Do not merge the large, divergent feature/security branches wholesale into `main`.
- Do not deploy to production or apply production migrations without explicit owner approval and a tested rollback/restore plan.
- Keep the existing production deployment unchanged while preview, database and payment prerequisites remain unresolved.
- A passing CI workflow is not a penetration test, a payment settlement test, or proof of production readiness.
