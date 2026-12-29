# DHL Express live-rate integration

## Dispatch origin
- Beulahairs dispatch origin: Barcelona, Spain, 08042.
- Checkout currency: EUR.
- Primary carrier: DHL Express MyDHL API (Rating).

## Required DHL onboarding
Create/verify a DHL Express business account and request MyDHL API access for the **Rating** service. DHL requires account-specific access and technical acceptance before production use. Test and production credentials are distinct.

Official references:
- MyDHL API overview and onboarding: https://www.dhl.de/en/geschaeftskunden/express/business-loesungen/mydhlapi.html
- DHL Developer Portal: https://developer.dhl.com/
- DHL technical specifications: https://www.dhl.de/de/geschaeftskunden/express/alles-rund-um-dhl-express/infos-knowhow/online-versandsysteme/versandsysteme/individuelle-versandloesungen/entwickler-spezifikationen.html

## Vercel environment variables
Set these directly in Vercel (never paste secrets into GitHub or chat):
- `DHL_API_KEY`
- `DHL_API_SECRET`
- `DHL_ACCOUNT_NUMBER`
- `DHL_ENVIRONMENT` = `test` until DHL confirms production access; then `production`
- `DHL_PACKAGE_LENGTH_CM`
- `DHL_PACKAGE_WIDTH_CM`
- `DHL_PACKAGE_HEIGHT_CM`
- `DHL_ITEM_WEIGHT_KG` (default packed weight per product unit used for initial rating)
- Optional: `DHL_API_BASE_URL` for an explicitly supplied DHL endpoint.

The package dimensions and item weight must be measured from the actual Beulahairs packaging and products. Do not use example or guessed values. For accurate multi-item shipments, per-product packed weight and cartonization should replace the initial single-carton profile.

## Current checkout behaviour
- The server requests the DHL quote; the browser cannot supply or override the price.
- When a valid EUR quote is returned, the server recalculates the order total and stores the DHL service and quote metadata.
- If DHL credentials, packaging profile, or a valid quote are unavailable, the order can still be submitted for WhatsApp handling, but shipping is explicitly marked as requiring a manual quote and the customer is told that shipping is not included in the displayed amount.
- No shipping fee or delivery promise is fabricated.
- Payment remains manual through WhatsApp; no online payment is started.

## Database
Apply `database/migrations/010_dhl_shipping_quotes.sql` to the production Neon database before deploying the shipping-enabled order API.
