# Beulahairs Worldpay production rollout

## Current integration contract

The current application code expects these server-only Vercel environment variables:

- `WORLDPAY_ENVIRONMENT`: exactly `try` or `live` (defaults to `try`).
- `WORLDPAY_API_USERNAME`: Worldpay API username.
- `WORLDPAY_API_PASSWORD`: Worldpay API password.
- `WORLDPAY_ENTITY`: Worldpay merchant entity.
- `NEXT_PUBLIC_SITE_URL`: canonical HTTPS store origin used by the Alipay+ return flow; currently the code requires `https://beulahair.com`.

Do not use the older suggested names `WORLDPAY_CLIENT_ID`, `WORLDPAY_CLIENT_SECRET`, or `WORLDPAY_MERCHANT_ENTITY` for this implementation. Never expose credentials through `NEXT_PUBLIC_*`, commit them to GitHub, or send them in chat.

## Payment provider

Worldpay is the only customer payment provider in the current application scope. The current checkout includes hosted card payment and an Alipay+ route. Availability of each method depends on the Worldpay merchant agreement and enabled products. Do not assume Alipay+ is enabled for the merchant.

## Deployment and activation rule

A successful deployment does not mean payments are live. Do not set `WORLDPAY_ENVIRONMENT=live` or enable real charges until:
1. Worldpay has approved the legal merchant entity for ecommerce acquiring and confirmed the production API product.
2. The merchant has received production API credentials and the correct entity value from Worldpay.
3. The production credentials are stored as encrypted server-side Vercel environment variables.
4. The payment schema is applied and verified in the production database.
5. Try-environment transaction and failure cases have been tested.
6. Worldpay's required event notification/webhook mechanism and authentication have been confirmed and implemented or the provider-approved reconciliation process has been documented.
7. Refund, dispute, settlement, SCA/3DS, privacy, PCI-scope, tax and consumer-return requirements have been reviewed.

## Database migration

Apply `database/migrations/005_payments_and_supplier_payouts.sql` only after confirming a current database backup. Also review and apply `database/migrations/007_worldpay_alipay_plus.sql` if Alipay+ is approved and intended. Verify the resulting schema before enabling checkout.

## Current implementation limitations to close

- The repository contains hosted card and Alipay+ initiation routes and a status-query route, but no Worldpay event-notification webhook route was found on `main`.
- The order-creation route deducts stock when the order is created, before payment is confirmed. This needs a tested reservation/expiry/release flow so abandoned or failed checkouts do not strand stock.
- The scheduled GitHub Actions workflow calls `/api/cron/release-stock-reservations`, but that endpoint was not present in the `main` source tree when reviewed. Verify and fix this before relying on scheduled cleanup.
- Do not interpret a browser return URL as proof of payment. Only a verified Worldpay status or authenticated provider event may mark an order paid.
- Refunds, duplicate events, delayed settlement, cancellation, failed payment and stock restoration require end-to-end tests.

## Safe release checklist

1. Confirm current production database backup and migration state.
2. Confirm Worldpay merchant onboarding, permitted payment methods and production credentials directly in the merchant dashboard.
3. Configure the exact environment variable names listed above in Vercel; never disclose their values in chat.
4. Implement and verify authenticated, idempotent provider notifications or the provider-approved reconciliation mechanism.
5. Implement stock reservation expiry and restoration; ensure the cleanup workflow calls a real protected endpoint.
6. Test successful, declined, duplicate, delayed, cancelled and refunded payments in Worldpay Try.
7. Verify order totals against provider transaction amounts and currency.
8. Obtain Worldpay approval and explicit release sign-off before switching the environment to `live`.
9. Perform a monitored low-value production transaction only after all preceding checks pass.
