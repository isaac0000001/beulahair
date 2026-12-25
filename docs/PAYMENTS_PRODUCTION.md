# Beulahairs Stripe and PayPal payment rollout

## Payment provider

Stripe is the primary payment gateway for Beulahairs. PayPal is offered as an additional payment method through Stripe Checkout's dynamic payment-method selection. This is a single Stripe integration: customers select card or PayPal on Stripe's hosted checkout page. A separate PayPal API integration is not required for this design.

The Spanish company must complete Stripe's business verification using its genuine legal name, company registration details, Spanish registered address, beneficial-owner/director information and business bank details. Do not use a personal account for company trading unless Stripe explicitly confirms that the account has been converted/approved for the legal entity.

## Required hosting environment variables

Set these values directly in the hosting provider's environment settings. Never commit them to GitHub or send them in chat.

- \`STRIPE_SECRET_KEY\`: Stripe test key in Preview; Stripe live key in Production after business approval.
- \`STRIPE_WEBHOOK_SECRET\`: signing secret for the Beulahairs webhook endpoint.

Do not prefix either variable with \`NEXT_PUBLIC_\`.

## Enable PayPal in Stripe

1. Sign in to the Stripe Dashboard for the Spanish company.
2. Complete business verification and activate live payments when Stripe permits.
3. Open Settings, then Payment methods.
4. Find PayPal and complete its activation/connection requirements.
5. Confirm PayPal is active for the account and EUR Checkout.
6. The application deliberately omits a hard-coded payment-method allowlist so Stripe can display eligible dynamic payment methods. PayPal appears only when Stripe has enabled it for the account and transaction.

PayPal availability through Stripe is subject to Stripe's current country, business-type, risk and account requirements. Spain is within Stripe's listed EU availability, but approval is not automatic.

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

- Confirm Stripe has approved the Spanish legal entity for ecommerce payments.
- Confirm PayPal is enabled in the Stripe Dashboard.
- Add the live secret key and live webhook signing secret in the production host.
- Apply database migration \`012_stripe_paypal_checkout.sql\` after the existing payment foundation migration.
- Test card and PayPal in Stripe test mode, including successful payment, decline, cancellation, expiry, duplicate webhook delivery, delayed payment events, amount mismatch, and retries.
- Confirm the active production host and webhook URL before registering the live webhook.
- Review Spanish/EU VAT, consumer cancellation/returns, privacy, SCA/3DS and accounting obligations with qualified advisers.

This code change does not activate the Stripe account, create a PayPal agreement, set hosting secrets, apply database migrations, or turn on live payments. Those steps require the account owner and hosting/database access.
