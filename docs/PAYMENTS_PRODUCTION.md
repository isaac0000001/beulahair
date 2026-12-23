# Beulahairs payment production rollout

## Approved provider roles
- Worldpay is the only customer checkout payment provider.
- Airwallex is the supplier payout provider.
- Checkout.com, DPO Pay, Apple Pay and Google Pay are not part of this design.

## Important deployment rule
The payment schema migration is not the same as enabling payments. Do not enable live checkout or supplier transfers until the merchant accounts are approved, credentials are stored in Vercel environment variables, provider webhooks are configured, and sandbox tests pass.

## Database migration
Apply `database/migrations/005_payments_and_supplier_payouts.sql` to the production Neon database once, after confirming a current backup exists. Verify that these tables exist:
- payment_transactions
- customer_payment_methods
- payment_webhook_events
- suppliers
- supplier_payouts

## Worldpay customer payments
Use Worldpay's hosted/SDK card collection or tokenisation flow. Card numbers and CVV must never pass through Beulahairs application storage. Store only the Worldpay token reference and permitted display metadata (brand, last four digits, expiry). Require customer consent before saving a card. Verify payment events using the exact signature/authentication mechanism enabled for the merchant account. Deduplicate webhook event IDs and make payment state transitions idempotent. Only a verified provider confirmation may set an order to paid.

Suggested Vercel server-only variables (names must match the eventual adapter implementation):
- WORLDPAY_ENVIRONMENT (sandbox or production)
- WORLDPAY_CLIENT_ID
- WORLDPAY_CLIENT_SECRET
- WORLDPAY_MERCHANT_ENTITY
- WORLDPAY_WEBHOOK_SECRET

Never prefix provider secrets with NEXT_PUBLIC_. Never commit real values to GitHub or send them in chat.

## Airwallex supplier payouts
Use Airwallex beneficiary schema and validation APIs for personal and company beneficiaries. Keep bank details in Airwallex where supported; store the Airwallex beneficiary ID in Beulahairs. Require invoice reference, supplier verification, independent approval and an audit record before creating a transfer. The requester must not approve their own payout. Track transfer status from verified Airwallex webhooks and reconcile against provider statements.

Suggested Vercel server-only variables (names must match the eventual adapter implementation):
- AIRWALLEX_ENVIRONMENT (sandbox or production)
- AIRWALLEX_CLIENT_ID
- AIRWALLEX_API_KEY
- AIRWALLEX_WEBHOOK_SECRET

Never prefix provider secrets with NEXT_PUBLIC_. Never commit real values to GitHub or send them in chat.

## Go-live checklist
1. Confirm the Spanish legal entity is approved for Worldpay ecommerce acquiring and obtain its enabled API product, merchant entity, tokenisation and webhook configuration.
2. Confirm Airwallex has approved the Spanish legal entity for supplier payouts and confirm supported payout corridors for each supplier country/currency, including China.
3. Apply and verify database migrations.
4. Implement and test order reservation, payment initiation, payment status reconciliation, refunds, saved-card consent and card removal.
5. Implement beneficiary onboarding, invoice-backed payout approval, transfer initiation and webhook reconciliation.
6. Run sandbox tests for successful, declined, duplicate, delayed, cancelled and refunded payments; test payout failures and duplicate webhooks.
7. Review security, privacy, PCI scope, SCA/3DS, tax, consumer returns and accounting requirements with the providers and qualified advisers.
8. Enable production credentials only after all tests and provider approvals pass.

## Current limitation
The migration establishes the database foundation only. It does not itself connect provider accounts, initiate payments or transfers, nor make the existing checkout production-live. Existing order creation must be updated to use stock reservations and verified payment state transitions before customer payments are switched on.
