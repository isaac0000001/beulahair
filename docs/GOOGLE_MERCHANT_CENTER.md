# Google Merchant Center feed

Beulahairs exposes a product feed at:

- `https://beulahair.vercel.app/google-shopping.xml`

## Feed rules

- Includes only active products with a non-empty image URL and Spanish-language product description. The feed language is Spanish; this describes the current product content, not a Spain-only business target.
- Uses each product's real EUR price and current stock quantity.
- Reports `in_stock` or `out_of_stock` from the database.
- Links each item to its public product detail page.
- Does not invent GTINs, MPNs, ratings, shipping charges, delivery times or return terms.

## Merchant Center setup still required

1. Create or sign in to the Beulahairs Google Merchant Center account.
2. Set the feed language to Spanish because the current feed uses Spanish product titles and descriptions. Choose an initial target country or countries that match the actual delivery destinations and Google Merchant Center eligibility; do not assume one feed automatically covers every European country.
3. Add the feed URL above as a scheduled fetch. For additional European markets, create country-appropriate feed configurations and ensure product availability, shipping, returns, and local currency/pricing are accurate for each destination.
4. Configure shipping, delivery times, returns and business details in Merchant Center using the actual Beulahairs policies.
5. Review product diagnostics and resolve any missing identifiers or policy issues. Only mark identifier_exists as no where the product genuinely has no assigned GTIN/MPN and Google's rules allow it.
6. Verify the website/domain in Merchant Center and Search Console. The verified Vercel address can be used until a customer-owned custom domain is confirmed.

The current store displays EUR prices and provides English/Spanish content. Europe includes countries with different currencies, languages, consumer rules, and shipping requirements. Before enabling a new destination, confirm that Beulahairs can fulfil orders there and configure the correct shipping, returns, tax, price/currency, and localized product information. The feed does not guarantee approval or free product placements. Google reviews product data, website content and business policies independently.
