# Production database migration audit — 28 December 2026

**Project:** Beulahairs  
**Neon project:** `small-star-58624319`  
**Production branch:** `main` (`br-plain-flower-bhlwnp6o`)  
**Staging branch inspected:** `beulahairs-before-stripe-migrationss` (`br-wispy-frog-bhvsmxlf`)

This is a read-only schema inspection. No SQL writes, migrations, snapshot restores, or production data changes were performed.

## Confirmed production schema

The production branch currently contains the core storefront tables, `api_rate_limits`, stock reservation tables, payment tables, and the `payment_webhook_events` base table.

The following schema evidence was found:

| Change | Production observation | Assessment |
|---|---|---|
| 010 durable API rate limits | `api_rate_limits` exists | Present |
| 013 product SEO metadata | `products.seo_title`, `seo_description`, `seo_focus_keyword`, `seo_keywords`, `seo_image_alt`, `seo_description_en` exist | Present |
| 014 product language translations | `name_fr/de/it/pt/nl` and matching descriptions exist | Present |
| 015 administrator password resets | `admin_password_resets` table not found | Not present |
| 016 newsletter storage | `newsletter_subscribers` table not found | Not present |
| 017 webhook processing leases | `payment_webhook_events.processing_started_at` and `processing_attempts` not found | Not present |
| 018 localized SEO metadata | `seo_title_en/es`, localized SEO descriptions and image-alt columns not found | Not present |
| 019 MFA foundation | MFA encrypted-secret columns, recovery-code table and challenge table not found | Not present |
| 020 TOTP replay protection | `admin_users.mfa_last_totp_step` not found | Not present |
| 021 single live MFA challenge | `admin_mfa_challenges` not found | Not present |

No application migration ledger table was found in the inspected public schema. Migration history must therefore be reconciled using actual schema state and the documented deployment history, not guessed from a ledger.

## Backup and staging observations

- The only listed manual Neon snapshot is `beulahairs-pre-production-migrations-2026-12-28`, created at 07:12 UTC from the production branch.
- The production branch was updated later, at approximately 10:10 UTC. The 07:12 snapshot is therefore not a current pre-release recovery point.
- The existing branch `beulahairs-before-stripe-migrationss` is a child of production at parent timestamp 26 December 2026 12:04 UTC. It is not a current clone of production.
- Neither the old snapshot nor the old staging branch should be described as a verified current backup.

## Safe migration sequence

1. Verify a current restorable recovery point for the production branch, using the existing free Neon capabilities only.
2. Create or refresh an isolated staging branch from the current production state if the available plan permits this without cost.
3. Test migrations 015–021 in order on staging. Confirm migration 021's cleanup affects only the new MFA challenge table and review the resulting index.
4. Verify the full application code's expected schema against the staged database.
5. Run the full CI and staging smoke tests, including webhook idempotency/recovery, admin password reset, MFA enrollment/recovery, and locale/product SEO.
6. Only then schedule production migrations and deployment as a separately approved release operation.

## Important implementation notes

- Migration 018 backfills Spanish legacy SEO fields and creates localized SEO fields. Review row counts and null handling on staging before any production run.
- Migration 021 deletes duplicate MFA challenges before creating a unique index. It is scoped to `admin_mfa_challenges`, but it must still be tested before production.
- The newer application branch expects schema changes that are not currently present. Do not deploy that application branch against production until migrations are safely applied.
- The production payment webhook table has no lease columns. Do not deploy the lease-dependent webhook handler before migration 017.
- Do not enable newsletter marketing until consent capture, confirmation/double opt-in, and unsubscribe handling have been implemented and verified.
- Do not enable administrator MFA in production until migrations 019–021, secure encryption-key provisioning, recovery procedures, and deployed end-to-end tests are complete.

## Budget and safety

No paid plan upgrade or paid external service is assumed. No production migration was run during this audit. If the free Neon allowance cannot support a fresh snapshot or isolated branch, stop and ask the owner rather than incur a charge.
