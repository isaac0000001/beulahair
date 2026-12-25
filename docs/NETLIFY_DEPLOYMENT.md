# Netlify deployment and cutover plan

Beulahairs uses Next.js 15 App Router, server-side route handlers, and Neon PostgreSQL. Netlify's Next.js runtime supports App Router, server rendering, route handlers, and server functions. Netlify automatically configures its maintained OpenNext adapter for supported Next.js applications; do not pin an adapter version unless there is a tested reason.

## Build configuration

The repository includes `netlify.toml`:

- Build command: `npm run build`
- Publish directory: `.next`
- Node.js: 22

## Safe migration sequence

1. Create a Netlify site and connect GitHub repository `isaac0000001/beulahair`.
2. Keep the production branch as `main`; enable Deploy Previews for pull requests.
3. Use Netlify's generated `*.netlify.app` address for the first deployment. Do not change the production domain's DNS yet.
4. Configure environment variables in Netlify's site settings. Never commit secret values.
5. Use a separate Neon branch/database for preview testing if available. Do not test checkout, stock expiry, or destructive admin actions against production data.
6. Apply required database migrations to the intended database after taking a verified backup.
7. Verify storefront, product search, account registration/login, admin login, order creation, appointment APIs, health endpoint, and Worldpay Try-mode flow.
8. Configure the Worldpay webhook to the final Netlify domain only after the site is approved and the endpoint is reachable over HTTPS.
9. Configure an external scheduler to POST every five minutes to `/api/cron/release-stock-reservations` with `Authorization: Bearer <CRON_SECRET>`.
10. Only after all checks pass, attach the custom domain to Netlify and update DNS. Keep the Vercel production deployment available as a rollback target until the new site has been stable.

## Environment variables

Set these in Netlify's environment-variable UI, scoped to the correct deploy contexts:

- `DATABASE_URL` — Neon PostgreSQL connection string.
- `WORLDPAY_ENVIRONMENT` — `try` until merchant approval and testing are complete; never switch to `live` as part of the hosting migration.
- `WORLDPAY_API_USERNAME`, `WORLDPAY_API_PASSWORD`, `WORLDPAY_ENTITY` — Worldpay credentials supplied by Worldpay.
- `WORLDPAY_WEBHOOK_SECRET`, `WORLDPAY_WEBHOOK_KEY_ID` — webhook signing values supplied by Worldpay.
- `CRON_SECRET` — long random secret used to protect the stock-expiry endpoint.
- `RESEND_API_KEY`, `ORDER_NOTIFICATION_FROM` — order email delivery settings, if email notifications are enabled.

Do not paste secret values into GitHub issues, pull requests, source files, or chat. Set Preview values to test credentials and Production values to approved production credentials.

## Cost controls

Netlify currently offers a $0 Free plan with a hard monthly credit limit. When the Free plan limit is reached, projects can pause until the next billing cycle; the Free plan does not automatically charge for overages. Monitor usage before relying on it for an always-on shop. Confirm the current limits and billing terms in the Netlify dashboard before launch.

## Important production gates

- The current Vercel production site remains unchanged during this migration preparation.
- Do not change DNS until Netlify has a successful production build and the complete smoke test has passed.
- Do not run migration 009 on production until a backup has been verified and the deployment order in `INVENTORY_RESERVATIONS.md` is followed.
- Do not enable Worldpay Live until Worldpay has enabled the merchant account and webhook, and Try-mode payment/reconciliation tests pass.
