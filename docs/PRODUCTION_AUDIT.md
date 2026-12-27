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
- GitHub Quality Checks, Quality Gate and CodeQL passed for commit `a5bddc01797398922e99c6ed48acfa643b0a4d4e`. Later commits have new workflow runs; their results must be checked against the latest branch head before release.
- Vercel has rejected new deployments because the project's build/deployment rate limit was reached. There is no verified preview deployment for the latest development commits.
- Stripe secrets are not configured in the Vercel environment. Stripe checkout is therefore not confirmed as operational or live.
- Database migrations 017 and 018 have not been applied to the target database. Do not deploy application code that depends on their columns until the correct database has been backed up, migrated and verified.

## Work included on the development branch

- European market positioning and seven-language public SEO metadata.
- Seven-language product translation and localized SEO fields across admin product APIs, the admin editor, AI SEO generation and product detail metadata.
- Localized product image alt text on product pages.
- Stripe webhook processing leases to reduce concurrent duplicate processing and allow recovery after an abandoned processing attempt.
- Registration payload-size enforcement and IP rate limiting for verification-email resend requests.
- Updated migration instructions for localized product SEO and webhook processing leases.
- Corrected migration backfill expressions so generated English SEO titles stay within the database column length.

These are source-code changes. They are not evidence that the corresponding database migrations, payment account, email delivery, preview deployment or customer journeys are live and working.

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
- Obtain a successful preview deployment of the exact release commit.
- Confirm the latest GitHub Quality Checks, Quality Gate, dependency audit, TypeScript build and CodeQL results.
- Run automated and manual end-to-end tests for registration, login, admin product CRUD, cart, checkout, Stripe test payments, webhook retries, stock reservations, order status, appointments and all seven locale routes.
- Verify the sitemap, canonical URLs, hreflang alternates, robots rules and product structured data on the preview.

### Security and operations
- Administrator MFA and recovery remain outstanding; do not claim MFA protection.
- Review all admin API routes for server-side authorization and input validation.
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

- Keep the work on the existing development branch until review and testing are complete.
- Do not merge the large, divergent feature/security branches wholesale into `main`.
- Do not deploy to production or apply production migrations without explicit owner approval and a tested rollback/restore plan.
- Keep the existing production deployment unchanged while preview, database and payment prerequisites remain unresolved.
- A passing CI workflow is not a penetration test, a payment settlement test, or proof of production readiness.
