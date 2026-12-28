# European shipping setup

## Dispatch origin
- Beulahairs dispatch origin: Barcelona, Spain, 08042.
- Currency: EUR.

## Destination zones
1. Spain (ES)
2. European Union (the other 26 EU member states)
3. United Kingdom (GB)
4. Other European destinations (listed individually in src/lib/shipping.ts)

## Activation status: intentionally disabled
Every zone currently has enabled=false, rateEur=null, and deliveryEstimate=null. This is deliberate: no delivery price or delivery promise was supplied or verified. The zone map is groundwork only; it does not mean European checkout or shipping is live.

Do not enable a zone until a carrier quote and service scope have been checked from Barcelona 08042, packaging/weight assumptions are documented, VAT and customs treatment are reviewed, and the owner approves the customer-facing rate and estimate.

## Required before enabling checkout
- Confirm carrier and service for each destination zone.
- Set approved EUR fixed rates (or a documented free-shipping threshold) server-side.
- Set realistic delivery estimates from carrier evidence.
- Add destination country and postal-code fields to checkout.
- Calculate the shipping fee on the server; never trust a fee submitted by the browser.
- Persist shipping zone, fee, destination, and final order total consistently.
- Ensure payment sessions use the server-calculated final total.
- Test supported and unsupported destinations, tampered request bodies, refunds, and order notifications.

Until those steps are complete, checkout must not collect an order/payment for a destination whose shipping fee is unknown. Existing payment credentials and payment activation flags must not be changed as part of this configuration.
