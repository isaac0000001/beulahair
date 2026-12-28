# Beulahairs

Premium hair and beauty storefront built with Next.js, React and Neon Postgres. The product direction is a Spanish-first European customer experience with EUR pricing, refined lemon-green branding and accessible editorial design.

**Canonical storefront:** https://beulahair.vercel.app

## Product scope
- Storefront and product catalogue
- Product details, cart and customer accounts
- Spanish-first localisation with English, French, German, Italian, Portuguese and Dutch
- EUR product pricing
- Customer email verification and admin operations
- Stripe checkout foundation with a fail-closed payment switch
- Neon Postgres database and SQL migrations

**Shipping limitation:** checkout currently supports Spain only. A European account-country selector does not mean delivery is available to every country. Do not promise delivery outside supported destinations until carriers, rates, tax and returns arrangements are configured.

**Payment safety:** `PAYMENTS_ENABLED=false` must remain in place until the payment provider account, credentials, webhook verification, reconciliation and test matrix are complete and the owner approves activation. Never store raw card numbers or CVV in this application.

## Technology
- Next.js App Router
- React and TypeScript
- Tailwind CSS
- Neon Postgres via `@neondatabase/serverless`
- Vercel preview/production hosting

## Local development
Requirements: Node.js 22 and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

Set required environment variables in `.env.local`. Keep secrets out of source control and never expose server credentials through `NEXT_PUBLIC_*` variables.

## Quality checks
```bash
npx tsc --noEmit
npm run build
```

Run the repository's configured GitHub Actions quality workflow on each pull request. Add focused automated tests alongside new business logic.

## Database
Review numbered files in `database/migrations` and apply unapplied migrations in order using the documented database workflow. Do not run the full bootstrap schema against a live database as a substitute for migration tracking. Confirm a backup and recovery plan before production changes.

## Environment variables
Use `.env.example` as the reference list. Configure values separately for local, Preview and Production environments. Rotate exposed credentials immediately and never paste secrets into issues, pull requests or chat.

## Delivery and release policy
Work on feature branches and open pull requests. Verify the exact preview commit, CI results, mobile/desktop customer journeys, database state and operational requirements before merging or promoting to Production. A successful build alone is not a production-readiness certificate.

See [docs/ENTERPRISE_SIX_PHASE_ROADMAP.md](docs/ENTERPRISE_SIX_PHASE_ROADMAP.md) and [docs/ENTERPRISE_READINESS.md](docs/ENTERPRISE_READINESS.md) for the release plan and known owner actions.
