# Beulahairs launch audit reconciliation — 30 December 2026

## Authority and scope

This is a dated engineering audit of the repository and the connected Neon production/staging schemas. The latest owner-approved Beulahairs discovery decisions remain the product source of truth. This document does not authorize production deployment, payment activation, domain changes, or production database writes.

Brand and experience requirements remain: preserve the existing logo; use botanical green `#8CC63E`, ivory, cream, soft sage and blush; do not reintroduce champagne gold or a dark-tone theme; maintain a sophisticated premium presentation. The administrator is non-technical, so routine workflows need clear guided UI and AI assistance with human review.

Commercial operating rules remain: WhatsApp payment handoff (no payment processor activation without approval), DHL primary and UPS fallback where configured, admin-managed promotions, one discount per order, EUR accounting currency with customer-facing currency support, and centrally managed returns/exchanges/replacements.

## Verified production schema observations

Read-only inspection of Neon production branch `br-plain-flower-bhlwnp6o` confirmed:

- `api_rate_limits` exists with a unique bucket key, time window, request count and expiry index.
- `customers.preferred_language` is constrained to `en` and `es` only.
- `products` has translated name and description columns for EN/ES/FR/DE/IT/PT/NL, but the full set of per-language SEO title, description and image-alt columns is not present in production.
- `orders` has the existing discount amount field but does not yet have `discount_id` or `discount_code`.
- `discounts`, `order_items`, `audit_logs`, and `payment_webhook_events` exist.
- `payment_webhook_events` in production does not have the processing lease fields `processing_started_at` and `processing_attempts`.
- `admin_users` in production does not have the MFA secret/replay-protection columns present on the staging branch.
- Production and staging schemas are not interchangeable. Staging contains additional columns and tables that production does not. Do not promote a whole staging schema or assume that staging migrations are already applied to production.

## Verified staging differences

Read-only inspection of Neon staging branch `br-royal-wave-bhcas1rz` confirmed it contains:
- MFA fields on `admin_users`;
- password-reset and newsletter tables;
- webhook processing lease fields;
- seven-language product SEO fields.

The staging `customers.preferred_language` constraint was still EN/ES at the time of inspection. A language selector alone would therefore not complete seven-language customer preference support.

## Current GitHub implementation state — updated 31 December 2026

- PR #51 (footer contrast) is merged. Its merged commit quality workflow completed successfully.
- PR #53 (Customer 360 CRM metrics) is merged. Its merged commit quality workflow completed successfully.
- PR #52 (discount redemption) remains open/draft. Latest-head quality checks passed, but the workflow currently runs no automated tests because the repository has no test script. Migration 022 was applied and verified on an isolated Neon test branch. Do not deploy its code before the matching production migration is safely applied and checkout/concurrency tests pass.
- PR #54 (returns/exchanges/replacements) remains open/draft. Latest-head quality checks passed, but the workflow currently runs no automated tests because the repository has no test script. Migration 023 was applied and verified on an isolated Neon test branch. The workflow is review-only: approval does not automatically issue a refund, restock inventory or create a replacement order. Do not deploy its code before the matching production migration is safely applied and customer/admin workflow tests pass.
- PR #55 was closed as obsolete and not merged. Its database-only migration 013 was superseded by PR #57 and migration 024; do not apply migration 013.
- PR #57 (seven-language storefront) remains open/draft. Latest-head GitHub quality checks passed on `c7e39b29be5ffa802223ac853b32ee6eb6dd1939`, including TypeScript and Next.js production build. A follow-up fix now passes the selected customer language into the verification-email sender. Migration 024 was applied and verified on an isolated Neon test branch; production remains EN/ES and has not been migrated. Some long-form marketing/service copy remains English fallback, and transactional order emails remain English-only. The customer verification email has seven locale templates but still depends on Resend credentials.
- PR #15 and #16 are stale stacked security/Next.js branches and must not be merged wholesale. Review and selectively backport only changes that are still required and compatible with current main.

## Release blockers and required completion

### Database rollout
1. Obtain a restorable backup and verify the recovery procedure before production schema changes. The latest inventory found one manual production snapshot dated 28 December 2026, no automatic snapshot schedule, and Neon rejected a new snapshot on 31 December because the project snapshot limit was exceeded. The existing snapshot is not a current pre-migration backup; resolve snapshot capacity/retention and verify restore before any production schema change.
2. Migration 024 (seven-language), 022 (discounts) and 023 (returns) were tested and their resulting schemas verified on an isolated Neon branch. Migration 013 is obsolete; do not apply it.
3. Review and apply production migrations only after explicit owner approval.
4. Keep application changes that depend on new columns/tables out of production until the corresponding migration is verified.

### Security and administration
1. Complete an authorization review of every admin API, including role-level permissions.
2. Complete MFA implementation, recovery, key management and production migration review.
3. Complete webhook idempotency/lease behavior review without enabling a payment provider that the owner has not approved.
4. Verify rate limits on sensitive public and authenticated endpoints.
5. Complete audit-log coverage and operational alerting.

### Customer experience and internationalization
1. Complete remaining seven-language marketing/service copy and verify transactional customer emails; current PR #57 documents English fallback for some long-form pages and English-only order notifications.
2. Add and verify the seven-language database preference constraint and localized SEO fields.
3. Complete currency display and exchange-rate handling without mixing currencies in financial totals. EUR remains the accounting currency.
4. Complete end-to-end tests for checkout/WhatsApp handoff, promotions, customer 360, returns, shipping and admin operations.

### External services and operations
1. Transactional email is currently implemented with Resend. The Vercel project has GMAIL_FROM_EMAIL and GMAIL_FROM_NAME settings, but the application does not consume them; RESEND_API_KEY, RESEND_FROM_EMAIL and ORDER_NOTIFICATION_FROM are not configured. Gmail SMTP has not been implemented. Do not claim email delivery works until the provider integration and a real delivery test are completed.
2. Configure DHL credentials and parcel profiles; configure UPS as fallback only where supported. Never invent credentials or claim live quotes without a successful carrier response.
3. Confirm the production domain with the owner before changing domains or DNS. No domain changes are authorized by this audit.

## Hosting limitation

The owner has asked that work continue without changing the Vercel deployment limit. Do not upgrade a plan or attempt to bypass the limit. Continue source work, GitHub checks, schema review and isolated testing. A successful GitHub build is not proof that the latest code is live in production.

## Status language

Use these terms precisely:
- **Implemented:** code exists in a branch or merged commit.
- **CI passed:** the named GitHub workflow completed successfully for the stated commit.
- **Migration tested:** the exact migration ran successfully on an isolated branch and its resulting schema was checked.
- **Production migrated:** the migration was applied to the production branch and verified.
- **Deployed/live:** the exact production deployment is READY and its live behavior has been checked.

Do not describe Beulahairs as fully launched, fully translated, payment-enabled, or production-secure until the corresponding release gates have been completed.
