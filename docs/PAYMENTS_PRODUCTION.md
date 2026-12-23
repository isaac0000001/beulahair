# Beulahairs Worldpay production rollout

## Payment provider
Worldpay is the only payment provider in the current Beulahairs scope. Airwallex supplier payouts are deferred and are not included in the current database migration or application rollout. Checkout.com, DPO Pay, Apple Pay and Google Pay are excluded.

## Important deployment rule
The payment schema migration is not the same as enabling payments. Do not enable live checkout until the Worldpay merchant account is approved, credentials are stored in Vercel environment variables, webhooks are configured, and sandbox tests pass.

## Database migration
Apply `database/migrations/005_payments_and_supplier_payouts.sql` to the production Neon database once, after confirming a current backup exists. Verify that these tables exist:
- payment_transactions
- customer_payment_methods
- payment_webhook_events

## Worldpay customer payments
Use the Worldpay hosted/SDK card collection or tokenisation flow supported by the approved merchant account. Card numbers and CVV must never pass through Beulahairs application storage. Store only the Worldpay token reference and permitted display metadata (brand, last four digits, expiry). Require customer consent before saving a card. Verify payment events using the exact signature/authentication mechanism enabled for the merchant account. Deduplicate webhook event IDs and make payment state transitions idempotent. Only a verified provider confirmation may set an order to paid.

Suggested Vercel server-only variables (names must match the eventual adapter implementation):
- WORLDPAY_ENVIRONMENT (sandbox or production)
- WORLDPAY_CLIENT_ID
- WORLDPAY_CLIENT_SECRET
- WORLDPAY_MERCHANT_ENTITY
- WORLDPAY_WEBHOOK_SECRET

Never prefix provider secrets with NEXT_PUBLIC_. Never commit real values to GitHub or send them in chat.

## Go-live checklist
1. Confirm the Spanish legal entity is approved for Worldpay ecommerce acquiring and obtain its enabled API product, merchant entity, tokenisation and webhook configuration.
2. Apply and verify the database migration.
3. Implement and test order reservation, payment initiation, payment status reconciliation, refunds, saved-card consent and card removal.
4. Run sandbox tests for successful, declined, duplicate, delayed, cancelled and refunded payments.
5. Review security, privacy, PCI scope, SCA/3DS, tax, consumer returns and accounting requirements with Worldpay and qualified advisers.
6. Enable production credentials only after provider approval and all tests pass.

## Current limitation
The migration establishes the Worldpay database foundation only. It does not itself connect the merchant account, initiate payments, or make checkout production-live. Existing order creation must be updated to use stock reservations and verified payment state transitions before customer payments are switched on.
