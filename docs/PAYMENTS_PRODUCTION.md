# Beulahairs — Stripe payment setup and production checklist

## Agreed payment architecture

Stripe is the payment processor for Beulahairs, and the storefront charges customers in EUR. **PayPal must remain available as a payment method through Stripe Checkout's dynamic payment-method feature** when Stripe enables it for the verified business and EUR transaction. This is not a separate PayPal API integration. Worldpay, Flutterwave, Paystack, Airwallex, Checkout.com, and DPO Pay are not part of this architecture.

Checkout uses Stripe-hosted Checkout Sessions. Stripe is responsible for collecting and processing payment details. The application creates sessions from server-verified order totals and confirms payment only from Stripe's signed webhook or a server-to-server status check.

Keep Stripe Checkout's dynamic payment methods enabled; do not hard-code a restrictive payment-method allowlist that would hide eligible options. In the Stripe Dashboard, enable PayPal under Payment methods for the verified business account, and confirm Stripe lists it as eligible for the account's country, business type, currency and transaction. Cards and other approved Stripe-supported methods may also appear. PayPal availability is subject to Stripe approval and eligibility; do not promise it will appear until verified.

## Required Vercel environment variables

Add these in Vercel → Project → Settings → Environment Variables. Keep them server-side; never use a `NEXT_PUBLIC_` prefix, commit them to GitHub, or paste secret values into chat.

| Variable | Preview / test | Production |
|---|---|---|
| `STRIPE_SECRET_KEY` | Stripe test secret key (`sk_test_…`) | Stripe live secret key (`sk_live_…`) only after account approval |
| `STRIPE_WEBHOOK_SECRET` | Test webhook endpoint signing secret (`whsec_…`) | Live webhook endpoint signing secret (`whsec_…`) |

Use separate test and live credentials. A test key and its webhook secret must never be used for live payments, and live credentials must not be used in Preview.

**Current deployment check:** the Beulahairs Vercel project did not return either `STRIPE_SECRET_KEY` or `STRIPE_WEBHOOK_SECRET` in its environment-variable list at the time of this review. Checkout therefore cannot be activated until the owner adds the correct test credentials and redeploys.

## Enable PayPal through Stripe\n\n1. Open the verified Beulahairs Stripe account and complete its business verification.\n2. In Stripe Dashboard, open Settings → Payment methods.\n3. Find PayPal and complete any activation or account-linking steps Stripe requests.\n4. Confirm PayPal is enabled for EUR Checkout and available to the business.\n5. Test PayPal in Stripe test mode if Stripe makes the method available in that mode.\n\nBeulahairs uses Stripe Checkout for the payment session and webhook lifecycle. There must not be a separate PayPal API secret, checkout route, or independent PayPal webhook in this implementation.\n\n## Stripe webhook configuration

Register this endpoint in the Stripe Dashboard for the matching mode:

`https://beulahair.vercel.app/api/payments/stripe/webhook`

Subscribe to these events:
- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`

Copy the endpoint signing secret into the matching Vercel environment's `STRIPE_WEBHOOK_SECRET`, then redeploy that environment. Test and live webhook endpoints have different signing secrets.

The webhook handler verifies the signature against the raw request body, applies a timestamp tolerance, records event IDs to prevent duplicate processing, validates order/payment metadata, and checks the amount and EUR currency before updating payment state. The customer return page is not accepted as proof of payment.

## Checkout and inventory behavior

- The server loads the order from the database; it does not trust a price submitted by the browser.
- The order must be denominated in EUR and have an active stock reservation.
- Stripe Checkout Sessions are created with an idempotency key.
- A stock reservation lasts 45 minutes; the Checkout Session is configured to expire earlier.
- A paid Stripe event commits the reservation. Expired or failed sessions release uncommitted stock.
- If payment succeeds after the reservation has expired, the order is flagged for manual inventory review rather than silently overselling.

## Safe test plan — test mode only

Before switching on live payments, verify all of the following using Stripe test credentials and test payment methods:

1. A valid order creates exactly one Checkout Session with the correct order number, total and EUR currency.
2. Repeated checkout requests reuse an open session or create no duplicate chargeable session.
3. A successful test payment is marked paid only after Stripe confirmation.
4. A declined test payment does not mark the order paid.
5. Customer cancellation leaves the order unpaid and allows a safe retry while stock remains reserved.
6. An expired session releases the stock reservation.
7. Duplicate webhook delivery is idempotent.
8. Invalid webhook signatures are rejected.
9. Amount, currency, order-reference and metadata mismatches are rejected for manual review.
10. The customer return page cannot independently mark an order as paid.

Do not use real customer cards or initiate live charges during testing.

## Before accepting real payments

- Complete Stripe's business verification for the actual legal business entity and confirm the account is permitted to accept payments for this business.
- Confirm payout bank details and the EUR settlement arrangement in Stripe.
- Add live credentials only after Stripe has approved live processing.
- Register the live webhook endpoint and use its live signing secret.
- Run the complete test-mode checklist above.
- Confirm tax/VAT treatment, consumer cancellation and returns, privacy/cookie notices, shipping terms, and customer support details for Spain with qualified advisers.

This code and documentation do not create or approve a Stripe account, add credentials to Vercel, register a webhook in Stripe, or activate live payments. Those account-owner actions are still required.
