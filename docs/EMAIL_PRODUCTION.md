# Beulahairs transactional email (Gmail API)

Beulahairs sends account-verification and order notifications through the Gmail API using OAuth 2.0. The application does not store a Gmail password or app password.

## Required Vercel environment variables

Set these in Preview first, then Production after testing:

- `GMAIL_USER`: the Gmail mailbox that will send messages (the intended mailbox is `isaaciwayemi@gmail.com`).
- `GMAIL_FROM_NAME`: display name, normally `Beulahairs`.
- `GMAIL_CLIENT_ID`: OAuth 2.0 client ID from Google Cloud.
- `GMAIL_CLIENT_SECRET`: OAuth 2.0 client secret.
- `GMAIL_REFRESH_TOKEN`: long-lived OAuth refresh token with the Gmail send scope.
- `NEXT_PUBLIC_SITE_URL`: the verified canonical storefront URL used in email links.

Keep every Gmail credential server-side. Never prefix credentials with `NEXT_PUBLIC_`, commit them to Git, or paste them into chat.

## Google Cloud setup

1. Open Google Cloud Console and create or select a project owned by the business/operator.
2. Enable the Gmail API for that project.
3. Configure the OAuth consent screen with the real application name and contact details.
4. Create an OAuth 2.0 client appropriate for the secure authorization-code flow.
5. Request the least-privilege scope `https://www.googleapis.com/auth/gmail.send`.
6. Authorize the intended sending mailbox and obtain a refresh token using a trusted OAuth flow. Do not share the authorization code or token.
7. Add the resulting values to Vercel Preview environment variables and redeploy the preview.
8. Test account verification, admin order alerts and customer order acknowledgements using addresses you control.
9. Only after successful tests, add the same production credentials to Vercel Production.

If the OAuth consent application remains in Google's external-testing mode, refresh tokens may expire after seven days. Configure the consent screen and publishing status appropriately before relying on this for production.

## Message behavior

- Account verification messages contain a single-use, expiring verification link.
- Admin order alerts go only to active administrator addresses retrieved by the application.
- Customer order acknowledgements confirm that the order was created, not that payment was received.
- A payment confirmation must only be sent after the payment provider's authenticated webhook or reconciliation confirms the payment.
- If Gmail is not configured or delivery fails, the application logs a non-sensitive status and does not claim that the message was sent.

## Operational limits

A consumer Gmail mailbox is suitable for initial low-volume testing, but it is not a guaranteed high-volume transactional email service. Monitor sending limits, delivery and spam placement. For sustained commercial volume, use a dedicated business email delivery service or Google Workspace configuration with appropriate sending limits and domain authentication.
