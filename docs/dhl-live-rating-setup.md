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
- Optional: `DHL_API_BASE_URL` only when DHL supplies a different endpoint.

## Product packaging measurements
In Admin → Products, enter the actual packed weight (kg), length (cm), width (cm) and height (cm) for every product. Measure the item as it will be packed for dispatch, not the loose item. DHL live rating is only offered when every cart item has a complete measured profile. Orders with missing profiles remain accepted for WhatsApp handling, with shipping explicitly marked as requiring a manual quote.

The integration sends each unit's measured profile as a DHL package (maximum 30 packages in one rate request). This is conservative and avoids inventing carton sizes. If Beulahairs later uses consolidated cartons, add a measured cartonisation rule and validate it against actual packing operations.

## Current checkout behaviour
- The server requests the DHL quote; the browser cannot supply or override the price.
- On order submission, the server requests a fresh DHL quote from database-owned product measurements and uses the server result in the order total.
- When DHL returns an EUR billing-currency quote, the order stores the carrier, service, amount, quote reference and destination.
- If DHL credentials, product measurements, service availability or an EUR billing quote are unavailable, the order can still be submitted for WhatsApp handling. The order is marked `manual_quote_required`; the customer is told the delivery charge is not yet included and must be confirmed before payment.
- No shipping fee or delivery promise is fabricated.
- Payment remains manual through WhatsApp at +34 688 25 98 00; no online payment is started.
- DHL rating does not itself book a shipment or create a shipping label. Shipment booking/labels and tracking are a separate later integration.

## Database migrations
Apply both migrations to the production Neon database before deploying this branch:
1. `database/migrations/010_dhl_shipping_quotes.sql`
2. `database/migrations/011_product_shipping_profiles.sql`

After applying them, populate product parcel measurements in Admin → Products. Then add DHL test credentials to Vercel and test actual quotes in DHL's test environment. Switch to production credentials only after DHL approves the production application.
