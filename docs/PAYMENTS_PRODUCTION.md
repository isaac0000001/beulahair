# Beulahairs Stripe payment rollout

## Payment provider

Stripe is the primary payment gateway for Beulahairs. PayPal is offered as an additional payment method through Stripe Checkout's dynamic payment-method selection. This is a single Stripe integration: customers select card or PayPal on Stripe's hosted checkout page. A separate PayPal API integration is not required for this design.

The company must complete Stripe's business verification using its genuine registered legal entity, incorporation jurisdiction, registered address, beneficial-owner/director information and eligible business bank details. Confirm directly with Stripe that the actual incorporated entity and its country are supported for the intended ecommerce account. Do not misstate the company's location, use another person's account, or attempt to bypass country or onboarding restrictions. If Stripe does not support the registered entity, stop and obtain approval before selecting a different lawful payment arrangement.

## Required hosting environment variables

Set these values directly in the hosting provider's environment settings. Never commit them to GitHub or send them in chat.

- \`PAYMENTS_ENABLED\`: leave `false` until the complete release checklist below has passed; the application requires this explicit switch to be `true` as well as a valid Stripe key before creating orders or checkout sessions.
- \`STRIPE_SECRET_KEY\`: Stripe test key in Preview; Stripe live key in Production after business approval.
- \`STRIPE_WEBHOOK_SECRET\`: signing secret for the Beulahairs webhook endpoint.

Do not prefix either variable with \`NEXT_PUBLIC_\`.

## Enable PayPal in Stripe

1. Sign in to the Stripe Dashboard for the verified legal entity.
2. Complete business verification and activate live payments when Stripe permits.
3. Open Settings, then Payment methods.
4. Find PayPal and complete its activation/connection requirements.
5. Confirm PayPal is active for the account and EUR Checkout.
6. The application deliberately omits a hard-coded payment-method allowlist so Stripe can display eligible dynamic payment methods. PayPal appears only when Stripe has enabled it for the account and transaction.

Any additional payment methods offered through Stripe are subject to Stripe's current country, business-type, risk and account requirements and must be explicitly enabled for the verified business. The application does not guarantee that PayPal or any other method will appear.

## Register the Stripe webhook

Endpoint:

\`https://<your-active-production-host>/api/payments/stripe/webhook\`

Subscribe to:
- \`checkout.session.completed\`
- \`checkout.session.async_payment_succeeded\`
- \`checkout.session.async_payment_failed\`
- \`checkout.session.expired\`

Copy the endpoint's signing secret into \`STRIPE_WEBHOOK_SECRET\` in the hosting provider, then redeploy. Use a separate Stripe test webhook and test signing secret for Preview. Never use a test secret in Production.

The webhook verifies Stripe's signature against the raw request body, enforces a timestamp tolerance, deduplicates event IDs, checks the order/payment metadata, amount and EUR currency, and only marks an order paid after Stripe reports a paid Checkout Session. The customer return page is not trusted as proof of payment.

## Inventory and payment state

Orders reserve stock for 45 minutes. Stripe Checkout Sessions expire after 40 minutes, leaving time for the customer to return while keeping the inventory reservation active. A paid webhook/status verification commits the reservation. Expired or failed sessions release uncommitted stock. If a payment succeeds after a reservation has already expired, the order is marked for manual inventory review rather than silently overselling.

## Before live payments

- Confirm Stripe has approved the actual registered legal entity and country for ecommerce payments.
- Confirm the exact payment methods to be offered are enabled in the Stripe Dashboard.
- Add the live secret key and live webhook signing secret in the production host.
- Change `PAYMENTS_ENABLED` to `true` only after the owner approves the verified live configuration and all end-to-end checks have passed. Keep it `false` otherwise.
- Apply database migration \`012_stripe_paypal_checkout.sql\` after the existing payment foundation migration.
- Test card and PayPal in Stripe test mode, including successful payment, decline, cancellation, expiry, duplicate webhook delivery, delayed payment events, amount mismatch, and retries.
- Confirm the active production host and webhook URL before registering the live webhook.
- Review VAT, consumer cancellation/returns, privacy, SCA/3DS and accounting obligations in the company's incorporation jurisdiction and each intended customer market with qualified advisers. European targeting does not by itself establish EU establishment, tax registration or delivery capability.

This code change does not activate the Stripe account, create a PayPal agreement, set hosting secrets, apply database migrations, or turn on live payments. Those steps require the account owner and hosting/database access.
