# Beulahairs enterprise readiness register

Last reviewed: 27 December 2026
Repository: `isaac0000001/beulahair`
Work branch: `enterprise-curtain-navigation-dec-2026`
Pull request: #18

This is a code and deployment review, not a penetration test, payment-provider approval, legal opinion, or production certification. A feature is only considered complete after its dependencies are configured and its real customer journey has been tested.

## Current product decisions

- Market positioning: customers across Europe.
- Storefront languages: English, Spanish, French, German, Italian, Portuguese and Dutch.
- Customer-facing currency: EUR.
- Payment gateway: Stripe only. Do not add another gateway without the owner's explicit approval.
- Brand: light green and lemon-like green; avoid yellow and deep green.
- Canonical preview URL: `https://beulahair.vercel.app`. Do not assume ownership of `beulahair.com` until the owner confirms its domain account and DNS control.

## Existing capabilities found in the repository

- Next.js storefront with product catalogue, product pages, cart, checkout and customer account routes.
- Seven locale codes in the language provider, middleware, metadata and sitemap. Translation completeness still needs a page-by-page content review.
- Stripe Checkout, payment status and webhook route code. Online ordering and Stripe checkout are deliberately disabled by the fail-closed `PAYMENTS_ENABLED=false` switch. The customer checkout is clearly marked unavailable; the order and payment APIs reject requests until the owner authorizes activation. Live activation still depends on the real Stripe account, keys, webhook registration and test evidence.
- EUR product pricing is present, but the current order API accepts Spain only. Europe-wide shipping is not enabled yet. Confirm the supported destinations, carriers, shipping prices, delivery windows and returns policy before widening checkout or advertising Europe-wide delivery.
- Database-backed expiring stock reservations and a release function in migration 009.
- Database-backed API rate-limit storage in migration 010. Registration, admin login, appointment and contact endpoints already use rate limits; this work adds customer-login and admin-bootstrap limits.
- Product SEO metadata, locale-aware metadata, sitemap, robots rules and a Google Shopping feed route.
- Admin and customer authentication routes, role field and protected admin APIs.
- A stock-reservation cleanup endpoint protected by a constant-time secret comparison.

## Changes in pull request #18

- Add an accessible two-panel curtain transition for internal storefront page navigation.
- Respect reduced-motion preferences and bypass external, hash-only, download, API and admin links.
- Add a compact mobile navigation drawer and remove staff sign-in from the public navigation.
- Extend the seven-language product finder with debounced minimum/maximum EUR price filters, using the existing server-side price filter.
- Add the supplied TikTok, Instagram and Facebook links to the storefront footer.
- Add a Gmail API OAuth mailer for verification and order messages. Email delivery remains inactive until the owner configures Gmail OAuth credentials in Vercel.
- Send order-created notifications to active administrators and the customer. The customer message explicitly says order creation is not payment confirmation.
- Add rate limiting to customer sign-in and the one-time administrator bootstrap endpoint.

## Launch blockers and owner actions

### Deployment and verification
- The latest PR commit must pass the GitHub quality gate: dependency audit, TypeScript check and production build. Commit d4298b2 passed all three GitHub Actions checks and its Vercel preview deployment completed. A fresh production deployment and live smoke test are still required before production release.
- A manual request to the current preview product API returned HTTP 500 while the database connectivity and basic table-health endpoints returned healthy. The public schema check previously verified only table presence and one customer column; it did not verify all product translation fields. The schema readiness endpoint has now been expanded to check the five additional product-name/description translations, `reserved_stock`, stock-reservation table and durable rate-limit table. Re-run it after the updated code is deployed, and investigate any missing columns before release.
- Vercel's deployment API currently reports its free daily deployment quota has been exceeded (more than 100 deployments in the day). The most recent available preview is READY but was built from an earlier commit than the latest PR head. Retry a fresh deployment after the quota resets or resolve the account limit; do not treat an older preview build as proof for the latest commit.
- The Vercel project currently reports `live: false`; the latest deployment records are previews, not a confirmed production deployment. Production release remains blocked until database migrations, backup/restore evidence and the operational checks below are verified.
- Complete manual mobile/desktop testing of navigation, curtain transitions, account, cart, checkout, appointment and admin journeys after a fresh preview is available.

### Gmail
- Configure `GMAIL_USER`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` and `GMAIL_FROM_NAME` in Vercel Preview first.
- The Gmail API implementation is not active until these secrets exist and successful test messages are received.
- Test verification emails, admin order alerts and customer order acknowledgements. Confirm sender reputation and delivery. Consumer Gmail has sending limits and is not a guaranteed high-volume transactional provider.

### Stripe and orders
- Confirm the Stripe account is approved for the actual legal business and EUR sales.
- Configure separate test/live Stripe secrets and webhook signing secrets in the correct Vercel environments.
- Test successful payment, decline, cancellation, expiry, delayed events, duplicate webhooks, amount/currency mismatch and payment retries.
- Confirm the stock reservation cleanup schedule is actually configured and monitored.
- Verify that payment confirmation emails are sent only after authenticated Stripe webhook/reconciliation confirms payment.

### Salon scheduling
- The current appointment endpoint stores future appointment requests but does not enforce opening hours, staff capacity, service durations, blackout dates or overlapping appointment prevention. Do not enable appointment confirmations or advertise real-time availability until the owner supplies approved salon hours, service durations, staff/resource capacity, blackout dates, timezone and salon location.
- These require owner-approved salon hours, service durations, staff/resource availability, blackout dates, timezone and salon location before they can be implemented safely.

### Enterprise features not yet found in the current schema
- Persistent customer wishlists.
- Verified-purchase product reviews and moderation.
- Loyalty points and redemption ledger.
- Gift-card issuance, balance ledger, expiry/refund rules and checkout redemption.
- A customer CRM/support case workflow beyond existing customer/order records.

These should be added through reviewed migrations and tested APIs, not represented as working features until complete. Gift cards and loyalty require approved financial, tax, refund and programme rules before implementation.

### Operations and compliance
- Verify automated database backups and perform a restore drill.
- Configure uptime, error and payment-webhook monitoring with actionable alerts.
- Review access roles and audit logs across every admin endpoint.
- Confirm GDPR privacy/cookie handling, data-retention rules, Spanish/EU VAT, consumer withdrawal/returns, shipping prices/timelines and business identity with qualified advisers.
- Confirm domain ownership, DNS, sender-domain authentication and the public production hostname.

## Release rule

Do not merge or promote to production solely because a preview is visually complete. Require a successful current-commit quality gate, a fresh preview build, manual customer/admin journey tests, database migration and backup/restore evidence, monitoring, and owner approval of legal and operational details. Online payments must remain disabled until separately authorized and verified.


## Database bootstrap and maintenance updates

- `database/schema.sql` now includes the payment, stock-reservation, durable rate-limit, SEO and seven-language product columns required by the current application. It remains safe to re-run for a fresh or partially initialized database.
- Existing production databases must still apply each unapplied numbered migration in order; do not run the bootstrap file over production as a substitute for migration tracking.
- The reservation cleanup route accepts authenticated GET requests for Vercel Cron and POST requests for external schedulers. The hosting owner must configure the scheduler and `CRON_SECRET`; source code cannot create the external secret or scheduler account.
- The customer-facing checkout remains intentionally closed until the owner completes Stripe account approval, configures test/live secrets and webhook endpoints, and signs off the payment test matrix.
