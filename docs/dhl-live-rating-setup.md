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

## Secondary carrier: UPS Rating API
UPS is integrated as the secondary carrier. It is called only if DHL does not return a valid EUR rate. The application uses UPS OAuth 2.0 client credentials and the UPS Rating API; it does not compare or display competing carrier rates side by side.

Official references:
- UPS Developer Portal: https://developer.ups.com/
- UPS API onboarding and OAuth credentials: https://developer.ups.com/get-started
- UPS Rating API specification: https://github.com/UPS-API/api-documentation/blob/main/Rating.yaml

Create a UPS Developer Portal application, subscribe it to the Rating API, associate the relevant UPS shipper account, and obtain Client ID and Client Secret. Use the Customer Integration Environment for testing. UPS production access and an account are required before live fallback quotes can be returned.

## Vercel environment variables
Set these directly in Vercel (never paste secrets into GitHub or chat):
- `DHL_API_KEY`
- `DHL_API_SECRET`
- `DHL_ACCOUNT_NUMBER`
- `DHL_ENVIRONMENT` = `test` until DHL confirms production access; then `production`
- Optional: `DHL_API_BASE_URL` only when DHL supplies a different endpoint.

UPS fallback variables (set these directly in Vercel; never commit secrets):
- `UPS_CLIENT_ID`
- `UPS_CLIENT_SECRET`
- `UPS_ACCOUNT_NUMBER`
- `UPS_ENVIRONMENT` = `test` until UPS production access is approved; then `production`

## Product packaging measurements
In Admin → Products, enter the actual packed weight (kg), length (cm), width (cm) and height (cm) for every product. Measure the item as it will be packed for dispatch, not the loose item. Live carrier rating is only offered when every cart item has a complete measured profile. Orders with missing profiles remain accepted for WhatsApp handling, with shipping explicitly marked as requiring a manual quote.

The integration sends each unit's measured profile as a separate package to the selected carrier (maximum 30 packages in one rate request). This is conservative and avoids inventing carton sizes. If Beulahairs later uses consolidated cartons, add a measured cartonisation rule and validate it against actual packing operations.

## Current checkout behaviour
- The server requests a DHL quote first. If DHL cannot return a valid quote, it automatically tries UPS. The browser cannot supply or override either carrier's price.
- On order submission, the server requests a fresh DHL quote from database-owned product measurements and uses the server result in the order total.
- When either carrier returns an EUR quote, the order stores the actual carrier, service, amount, quote reference and destination.
- If DHL and UPS credentials, product measurements, service availability or EUR rates are unavailable, the order can still be submitted for WhatsApp handling. The order is marked `manual_quote_required`; the customer is told the delivery charge is not yet included and must be confirmed before payment.
- No shipping fee or delivery promise is fabricated.
- Payment remains manual through WhatsApp at +34 688 25 98 00; no online payment is started.
- DHL or UPS rating does not itself book a shipment or create a shipping label. Shipment booking/labels and tracking are a separate later integration.

## Database migrations
Apply both migrations to the production Neon database before deploying this branch:
1. `database/migrations/010_dhl_shipping_quotes.sql`
2. `database/migrations/011_product_shipping_profiles.sql`

After applying them, populate product parcel measurements in Admin → Products. Then add DHL test credentials to Vercel and test actual quotes in DHL's test environment. Switch to production credentials only after DHL approves the production application.
