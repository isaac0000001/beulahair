# Beulahairs six-phase enterprise programme

This programme is delivered in small, reviewable changes on feature branches. Each phase must pass its preview and quality checks before it is considered complete. A merged pull request is not, by itself, proof of production readiness.

## Brand direction
- Signature colour: lemon green, used as a distinctive accent rather than a full-page neon background.
- Supporting palette: warm ivory, soft champagne, muted rose and restrained olive/charcoal for readable contrast.
- Visual tone: premium European hair and beauty editorial, feminine, calm, confident and accessible.
- Market: Spain-led European storefront. Spanish is the default language; supported locales are Spanish, English, French, German, Italian, Portuguese and Dutch.
- Currency: EUR.

## Phase 1 — Luxury visual foundation
- Establish shared design tokens and consistent brand styling.
- Refine navigation, calls to action, form controls, product cards and footer.
- Keep motion subtle, accessible and respectful of reduced-motion settings.
- Review desktop and mobile layouts for readability, contrast and touch targets.

## Phase 2 — Navigation and interaction quality
- Verify the two-panel curtain transition on internal navigation.
- Test keyboard navigation, Escape handling, focus visibility and reduced-motion behaviour.
- Confirm mobile menu open/close behaviour and safe bypasses for external links, downloads, API routes and admin routes.

## Phase 3 — Shopping experience
- Improve product discovery, product details, cart clarity and checkout guidance.
- Add wishlist, verified-purchase reviews, hair finder and comparison only with persistent data models, moderation and privacy controls.
- Do not represent a feature as available until its complete customer and admin journeys are tested.

## Phase 4 — European customer experience
- Offer European account countries, explicitly including the United Kingdom.
- Keep account country selection separate from delivery eligibility.
- Preserve Spanish-first localisation and EUR pricing.
- Expand checkout destinations only after destination-specific carriers, rates, delivery promises, tax and returns requirements are approved and implemented. Current checkout support remains Spain-only.

## Phase 5 — Enterprise operations
- Review admin permissions, audit trails, product/inventory operations, order management and customer support workflows.
- Verify database migrations, idempotency, rate limits, inventory reservations and scheduled cleanup.
- Configure transactional email with a verified sender and test delivery.
- Keep payment credentials and other secrets server-side; never commit secrets.

## Phase 6 — Production assurance
- Run dependency/security checks, TypeScript checks, production builds and relevant automated tests.
- Test real preview journeys on mobile and desktop.
- Verify database migration state, backup/restore, monitoring, error handling and operational alerts.
- Complete GDPR/privacy/cookie, VAT, consumer withdrawal/returns, shipping and company-identity reviews with qualified advisers.
- Require owner approval before production promotion.

## Release gates
- Keep `PAYMENTS_ENABLED=false` until provider account, test/live credentials, webhook verification, reconciliation and payment test matrix are complete and the owner explicitly authorises activation.
- Do not enable Europe-wide shipping until every advertised destination is operationally supported.
- A green CI build does not replace browser testing, database verification, legal review or backup/restore evidence.
- Do not claim a fresh preview exists unless its deployment URL and commit are verified.
