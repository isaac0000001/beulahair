# Worldpay webhook setup

The production webhook endpoint uses your verified production hostname. Do not use a domain until you own/control it and have connected it to the hosting provider:

`https://<your-production-hostname>/api/payments/worldpay/webhook`

The endpoint requires Worldpay's `Event-Signature` HMAC header. It verifies the raw request body before processing, rejects unknown key IDs, records event IDs to prevent duplicate processing, checks the transaction reference and EUR amount, and marks an order paid only after `settled` is confirmed. `sentForSettlement` remains pending because the settlement request may still fail.

## Database migration

Before deploying this webhook route, back up the production database and verify that a restore is possible. Apply `database/migrations/011_worldpay_webhook_events.sql` to create the idempotent webhook event log. Apply it once; keep a record of the migration and its completion. The application webhook route depends on the `payment_webhook_events` table created by this migration.

## Hosting environment variables

Add these values in the chosen hosting provider's Environment Variables. Never put the shared secret in GitHub or send it in chat.

- `WORLDPAY_WEBHOOK_SECRET`: the webhook HMAC shared secret supplied by Worldpay.
- `WORLDPAY_WEBHOOK_KEY_ID`: the numeric key ID supplied by Worldpay for that secret.

Use the matching Try credentials and secret for Preview/testing, and the matching Live credentials and secret for Production. Do not reuse Try secrets in Production.

## Enable the webhook with Worldpay

1. Ask your Worldpay Implementation Manager to enable payment event webhooks and HMAC Event-Signature for the merchant entity, or enable events in the Worldpay eCommerce dashboard if your merchant account uses the SMB dashboard.
2. Register the HTTPS URL above.
3. Enable payment lifecycle events, including `authorized`, `sentForSettlement`, `settled`, `settlementFailed`, `refused`, `error`, `expired`, and `cancelled` where supported by the merchant product.
4. Obtain the HMAC shared secret and its numeric key ID from Worldpay.
5. Add the two environment variables to the production environment, then redeploy.
6. Run Worldpay Try test payments and confirm webhook delivery, signature validation, duplicate-event acknowledgement, amount/currency checks, and final settlement handling before switching to Live.

Worldpay requires HTTPS and expects an HTTP 200 acknowledgement. It retries events when it does not receive an acknowledgement. Its documentation recommends HMAC signature verification and describes the `Event-Signature` format as `keyId/SHA256/signature`.

## Important payment-state rule

An `authorized` event only confirms that funds are reserved, so the order remains pending. `sentForSettlement` confirms that a settlement request has been submitted, but the order remains pending and stock is not committed yet. Only `settled` marks the order paid and commits the stock reservation. A `settlementFailed` event releases an uncommitted reservation and marks the payment failed. Even `settled` means Worldpay has received the funds and is preparing transfer to the merchant bank; it is not a guarantee that the funds have arrived in the bank account. Payment Queries may lag by up to 60 seconds, so the customer-facing return page must continue to show a pending state until verified.

## Still required before live payments

- Merchant account approval and live credentials.
- Worldpay webhook registration and HMAC secret/key ID.
- Stock reservation expiry/release and safe retry behavior.
- Try-mode end-to-end tests covering success, decline, cancellation, timeout, duplicate webhook, amount mismatch, and delayed settlement.
- Reconciliation and refund procedures.
