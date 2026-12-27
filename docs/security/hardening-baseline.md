# Beulahairs security hardening

## Honest security and trust claims

Beulahairs must never claim that it is "unhackable", certified, independently audited, PCI DSS compliant, insured, or protected by a named vendor unless the exact claim has been independently verified and is current. Security controls are not certifications. A badge must never be copied from another provider or displayed without that provider's authorization and current eligibility.

Use accurate, narrow statements only. For example, after verifying the live deployment: "This page uses HTTPS encryption." For payments, describe the actual Stripe-hosted/payment flow and do not claim that Beulahairs itself stores or protects card data beyond what the integration actually does. Do not publish a security seal until the issuer confirms the business and grants permission.

## Current security baseline and known gaps

- Customer passwords are hashed with scrypt and random salts.
- Customer and admin session tokens are random and stored as SHA-256 digests in the database.
- Session cookies are HttpOnly, SameSite=Lax and Secure in production.
- Response headers include nosniff, frame denial, Referrer-Policy, Permissions-Policy, HSTS, and this branch adds cross-domain policy and DNS-prefetch controls.
- Admin login already calls the database-backed rate limiter.
- Customer login previously had no corresponding rate limit; this branch adds IP- and email-bucket limits. Customer registration also enforces an 8 KiB request-size ceiling, and verification-email resends are limited by IP in addition to the existing per-account one-minute cooldown.
- Administrator password-reset requests are rate-limited by IP and email, and use a generic response for known and unknown administrator addresses.
- Authentication and administrator account workflows use a shared bounded JSON reader that enforces actual UTF-8 body size rather than trusting `Content-Length`: 8 KiB for customer/admin sign-in, administrator creation/bootstrap and password-reset requests; product create/update permits up to 1.25 MB to preserve the existing base64 image upload limit; AI SEO requests are capped at 50 KB and translation requests at 16 KiB.
- Administrator reset confirmation is rate-limited by IP and token digest; token claiming, password replacement and session revocation are performed atomically.
- First-administrator bootstrap now has an IP limit and constant-time comparison for the bootstrap secret.
- Newsletter signups are rate-limited by IP and email, and newsletter table creation is moved into migration 016.
- Administrator translation requests are rate-limited per administrator to reduce misuse of the external translation service.
- The dependency audit identified vulnerable nested PostCSS releases under Next.js 15.5.31. This branch pins the Next.js PostCSS dependency to 8.5.35 without forcing a Next.js major upgrade. The updated dependency audit must pass before merge.
- The request proxy rejects cross-site browser mutations and requires an exact same-origin `Origin` header for all browser-facing state-changing API requests; missing, malformed or mismatched origins are rejected. Only the Stripe webhook and stock-reservation cron endpoint bypass browser-origin checks, and each has its own server-to-server authentication (Stripe timestamped HMAC signature and cron bearer secret).
- Stripe webhook events now use an atomic processing lease. Concurrent deliveries cannot claim the same event while its lease is active; failed or abandoned processing can be retried after the lease expires. Migration 017 adds the processing state, lease timestamp and attempt counter. This improves duplicate-delivery safety but does not replace end-to-end payment testing.
- The database-backed rate limiter and its cleanup function already exist in migration 010 (`010_durable_api_rate_limits.sql`). Verify that migration 010 has been applied before deploying this branch; without its `api_rate_limits` table, login and API throttling cannot work.
- The Vercel project Firewall was enabled for this project during this work. The active configuration reports generic attack, remote code execution, SQL injection and XSS detection groups, plus bot protection, in **log-only** mode. Log-only detection is not blocking and does not prove that attacks are prevented.
- Vercel rejected enabling its OWASP Core Ruleset with a 402 payment-required response because it is not available on the current plan. Further CRS changes were also rejected for that reason. No claim is made that OWASP managed protection is active.
- MFA for administrator accounts is not implemented by this change and remains a required pre-production security task.
- This repository is public. Secret scanning, push protection, Dependabot alert settings and private vulnerability reporting must be checked in GitHub repository settings; adding workflow/configuration files does not automatically enable every repository security feature.

## Database migration prerequisites

First verify that the existing migration `database/migrations/010_durable_api_rate_limits.sql` has been applied. It creates `api_rate_limits` and the `cleanup_expired_api_rate_limits()` function used by rate limiting.

After taking a restorable Neon backup, apply these three new migrations in order:

1. `database/migrations/015_admin_password_resets.sql`
2. `database/migrations/016_newsletter_subscribers.sql`
3. `database/migrations/017_webhook_processing_leases.sql`

Migration 015 creates the administrator password-reset token table and ensures the single-owner constraint exists. Migration 016 creates newsletter subscriber storage. Migration 017 adds atomic webhook processing lease fields and the `processing` state. Verify:

```sql
SELECT
  to_regclass('public.api_rate_limits') AS rate_limit_table,
  to_regclass('public.admin_password_resets') AS admin_password_resets_table,
  to_regclass('public.newsletter_subscribers') AS newsletter_table;
SELECT column_name
FROM information_schema.columns
WHERE table_name = 'payment_webhook_events'
  AND column_name IN ('processing_started_at', 'processing_attempts');
SELECT indexname
FROM pg_indexes
WHERE tablename IN ('api_rate_limits', 'admin_password_resets', 'newsletter_subscribers');
```

Expected: all three `to_regclass` values are non-null, and the second query returns both webhook lease columns. Do not deploy until migration 010 is confirmed and migrations 015, 016 and 017 have been applied.

Expired bucket cleanup can use the existing bounded cleanup function periodically:

```sql
SELECT cleanup_expired_api_rate_limits();
```

This removes only expired throttling metadata, not customer or commerce data.

## Controls still required before a security assurance statement

1. Administrator MFA with recovery codes, secure enrollment, and tested recovery.
2. Test the new same-origin/Fetch Metadata CSRF guard across every state-changing API route, including preview and production hostnames, and verify that Stripe webhook delivery is unaffected.
3. Review all admin API routes for server-side role/ownership authorization and input validation.
4. Verify Stripe webhook signature verification, processing-lease recovery, replay/idempotency handling, and order/payment state transitions.
5. Review Firewall logs and available plan features; consider a plan that includes OWASP managed rules if the cost is justified. Keep new rules in log mode until false positives and payment callback behavior are understood.
6. Verify GitHub secret scanning, push protection where available, Dependabot alerts and security updates, and CodeQL.
7. Add centralized error/security monitoring and alerting without logging passwords, tokens, full payment data, or unnecessary personal data.
8. Test backup restoration and incident-response steps.
9. Implement and verify newsletter consent evidence, confirmation and unsubscribe controls before sending marketing campaigns; do not claim GDPR/ePrivacy compliance based on these security changes.
10. Commission an independent penetration test and fix findings before making certification or audit claims.

## Deployment and rollout safety

- Keep this work on its security branch and review via pull request.
- Do not merge, deploy production, change payment providers, or enable live payments as part of this security branch.
- Preserve existing Stripe, checkout, order, inventory, customer and admin business logic except the explicitly documented rate limits, CSRF checks and reset-flow hardening.
- Confirm migration 010 is applied, then apply migrations 015, 016 and 017 before deploying the security changes.
- Validate normal login, failed login, 429 throttling, admin login, customer registration, cart, checkout, Stripe test-mode payment, webhook handling and order status after deployment.
- Start WAF rules in log/monitor mode where supported. Move to challenge/deny only after reviewing false positives and confirming that real customers and payment callbacks are not disrupted.
- A passing build is not a penetration test or a security certification.
