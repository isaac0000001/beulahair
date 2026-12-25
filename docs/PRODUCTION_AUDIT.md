# Beulahairs production audit and completion plan

Audit date: 25 December 2026
Repository: `isaac0000001/beulahair`
Audit baseline: `main` at `9624218c31814572f67ed39f0c9cf31f740128d6`

## Status

This is a source-code audit, not a live penetration test or a complete production certification. A successful TypeScript/build workflow only proves that the configured checks pass. It does not prove that customer journeys, payment settlement, database migrations, email delivery, or the administrator experience work in production.

A dedicated branch, `audit/production-hardening-dec-2026`, is being used so the live deployment is not changed while fixes are reviewed.

## Confirmed observations

### Storefront and navigation
- The homepage implemented its own header instead of using the shared `SiteHeader` component.
- The homepage header exposed an administrator login link in the public storefront.
- The homepage cart link did not display the shared cart quantity badge.
- The shared header already supports the bilingual navigation and cart-count events.

### Authentication and security
- Customer and administrator passwords are hashed with scrypt and session tokens are stored as SHA-256 hashes. This is a useful foundation.
- Session cookies are HttpOnly and SameSite=Lax. Production secure-cookie behavior depends on `NODE_ENV`.
- The reviewed customer login, registration, administrator login, contact, and appointment POST handlers have no application-level rate limiter.
- The administrator bootstrap endpoint relies on `ADMIN_BOOTSTRAP_SECRET`; it must be configured as a high-entropy secret and removed/disabled after the first owner is created.
- Route-level authorization is present on the reviewed administrator appointment and order APIs. Continue checking every admin route individually; middleware alone must never be the only authorization boundary.

### Orders, stock, and payments
- Order creation calculates product totals from database prices rather than trusting prices sent by the browser.
- Stock is decremented when the order is created, before payment is confirmed. A customer abandoning or failing checkout can therefore leave stock unavailable. A proper expiring reservation/release process is required before launch.
- Worldpay hosted payment page initiation and a payment-status polling endpoint exist.
- The repository tree contains no Worldpay webhook endpoint. Payment completion therefore needs a verified, authenticated provider-notification/reconciliation design; a browser return URL must never be treated as proof of payment.
- The current payment code requires live merchant credentials and a verified merchant entity. Do not enable live payments until Worldpay confirms the exact API product, authentication, webhook/signature requirements, and merchant configuration.
- An Alipay+ Worldpay route and migration are present. Confirm whether this payment method is actually part of the agreed checkout scope before exposing it. The agreed provider remains Worldpay.

### Salon appointments
- The reviewed appointment endpoint accepts future local appointment times in the Europe/Madrid timezone.
- The endpoint inserts appointments but does not check salon opening hours, service duration, staff availability, or overlapping bookings. It must not be advertised as a fully managed booking calendar until these rules are implemented and tested.
- Service durations, opening hours, staff capacity, blackout dates, and the salon's actual address are business inputs still required.

### Engineering and delivery
- `package.json` does not define a committed package-lock file in the reviewed project configuration. Reproducible dependency installation should be established with one package manager and a committed lockfile.
- The current GitHub quality workflow runs TypeScript checking and a Next.js production build. No automated end-to-end coverage for registration, checkout, appointments, or admin workflows was found in the reviewed tree.
- The current code specifies Next.js 15.5.31. This is the patched 15.5 maintenance release listed in the Next.js December 2026 security advisory; keep the framework and adapter dependencies patched.
- The database schema includes EUR and NGN fields/check constraints in some tables. The public Spain storefront and checkout must consistently use EUR only. Review any remaining NGN fields and remove or isolate them through a safe migration rather than destructive edits.

## Priority repair backlog

### P0 — before taking real orders or payments
1. Implement verified Worldpay webhook handling or the provider-approved authenticated notification/reconciliation mechanism, with signature/authentication validation, replay protection, idempotency, and amount/currency/order matching.
2. Replace immediate stock decrement with atomic, expiring stock reservations; release stock on failed, cancelled, or expired payment and reconcile delayed notifications.
3. Add durable rate limiting to login, registration, admin login, bootstrap, contact, appointment, and payment initiation endpoints.
4. Verify all admin API routes enforce server-side authorization and role permissions.
5. Complete Worldpay sandbox tests for success, refusal, duplicate notification, delayed result, cancellation, expiry, refund, and amount mismatch.
6. Confirm backups, restore procedure, and production migration state before applying schema changes.

### P1 — before public launch
1. Implement appointment availability rules: opening hours, service durations, staff/capacity, blackout dates, timezone handling, and concurrency-safe overlap prevention.
2. Complete customer email verification and password recovery using configured email delivery; verify that unverified-account behavior is deliberate and consistent.
3. Ensure all storefront pages use the same bilingual header, language persistence, currency display, and Spain-only shipping/checkout rules.
4. Add automated tests for customer journeys, admin authorization, order/stock transitions, and payment state transitions.
5. Commit a package lockfile and use `npm ci` in CI.
6. Add deployment checks so an untested preview/build cannot be promoted to production.

### P2 — operational and legal readiness
1. Confirm Spanish business identity, registered address, VAT/tax treatment, consumer returns/cancellation policy, privacy/cookie notices, shipping costs/timelines, and customer support details with qualified advisers.
2. Configure production email, domain DNS, monitoring, alerting, log retention, and backup restoration drills.
3. Verify mobile accessibility, page performance, SEO metadata, image rights/optimization, and English/Spanish content quality.

## Agreed product constraints
- Market: Spain only.
- Languages: English and Spanish.
- Customer-facing currency: EUR only.
- Payment provider: Worldpay only, pending merchant approval and production credentials.
- Visual identity: premium, feminine, light green and lemon-like green; avoid yellow and deep green.
- Do not introduce Nigeria-facing storefront, NGN customer pricing, Airwallex, Checkout.com, DPO Pay, Apple Pay, or Google Pay unless explicitly requested.

## Completion evidence required

A phase is complete only when all applicable evidence exists:
- a reviewed code change on the audit branch;
- successful TypeScript and production build checks;
- automated tests for the changed behavior;
- a successful preview deployment;
- a manual test of the customer/admin journey on that preview;
- production deployment confirmation and a live-site verification after approval.

## Current implementation note

The homepage was changed on this audit branch to use the shared `SiteHeader`, removing the public administrator link from the homepage and restoring the shared cart-count behavior. This change has not been merged or deployed to production.
