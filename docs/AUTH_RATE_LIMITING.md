# API rate limiting

Beulahairs uses PostgreSQL-backed fixed-window rate limits so limits work across serverless instances and hosting providers.

## Current limits

| Endpoint | Client-address limit | Email limit | Window |
|---|---:|---:|---:|
| Admin sign-in | 20 | 8 | 15 minutes |
| Customer registration | 20 | 5 | 1 hour |
| Appointment requests | 10 | 5 | 1 hour |
| Contact submissions | 10 | 5 | 1 hour |
| Order creation | 10 | 5 | 15 minutes |
| Stripe checkout initiation | 20 | 10 | 15 minutes |
| Stripe payment-status verification | 30 | 10 | 5 minutes |

Excess requests receive HTTP 429 and a \`Retry-After\` header. Limits are applied by both client address and normalized email where an email is supplied.

Rate-limit bucket identifiers are SHA-256 hashed before storage. Raw IP addresses and email addresses are not written to the rate-limit table. The counters are updated atomically in PostgreSQL, avoiding per-instance in-memory limits.

## Deployment

Apply \`database/migrations/010_durable_api_rate_limits.sql\` after migration 009 and before deploying code that uses these limits. The existing protected maintenance endpoint also removes expired rate-limit buckets:

\`POST /api/cron/release-stock-reservations\`

Keep the five-minute scheduler and \`CRON_SECRET\` configuration. If the maintenance endpoint is not scheduled, expired buckets remain until their keys are used again; schedule it as documented in \`INVENTORY_RESERVATIONS.md\`.

## Operational note

These controls are an additional layer, not a substitute for WAF/bot protection, multi-factor authentication, breached-password checks, or monitoring. Tune limits using real traffic and support experience before public launch.
