# Order stock reservations

Beulahairs keeps physical on-hand inventory in `products.stock_quantity` and tracks temporary checkout holds in `products.reserved_stock`.

## Lifecycle

1. Creating an order locks the requested product rows and checks `stock_quantity - reserved_stock`.
2. The order increments `reserved_stock` and records an order-level reservation that expires after 45 minutes.
3. Worldpay authorization does not consume stock.
4. A verified `sentForSettlement` or `settled` event commits the reservation: physical stock and reserved stock are both reduced.
5. A verified failed/expired/cancelled payment releases the reservation and cancels the unpaid order.
6. Expired reservations are released by the scheduled endpoint. New order creation also runs expiry cleanup before checking stock.

The database functions `commit_order_stock_reservation` and `release_order_stock_reservation` lock the reservation row and are idempotent. A payment captured after its hold has expired is recorded as paid but sets `orders.inventory_review_required = TRUE`; staff must review fulfilment rather than assume inventory is available.

## Database deployment

Apply `database/migrations/009_order_stock_reservations.sql` to the production Neon database before deploying application code that creates orders. Take a database backup first. The migration is additive and safe to re-run.

## Scheduled expiry

Configure a scheduler to send an authenticated HTTP GET or POST every 5–15 minutes to:

`/api/cron/release-stock-reservations`

Include:

`Authorization: Bearer <CRON_SECRET>`

Set `CRON_SECRET` to a long random value in the production hosting environment. Do not put it in source control or send it in chat. The endpoint supports GET (for Vercel Cron) and POST (for external schedulers). It returns the number of reservations released and expired rate-limit buckets deleted. It is safe to run repeatedly.

For Netlify, configure an external scheduler/cron service to call this protected endpoint; the endpoint is hosting-provider independent. Keep the database URL and cron secret in Netlify environment variables if/when the app is migrated there.

## Checkout expiry

The checkout API refuses to create a Worldpay session unless the order still has an active reservation. Customers whose 30-minute hold expired must place a fresh order so stock is checked again.

## Operational checks

- Confirm reservation expiry and release with a test order in Worldpay Try mode.
- Confirm authorization leaves stock reserved.
- Confirm capture reduces physical stock once.
- Replay the same webhook and confirm stock does not change again.
- Confirm failed and expired payments release stock once.
- Confirm a late capture sets `inventory_review_required`.
- Do not enable Worldpay Live until these tests and payment reconciliation pass.
