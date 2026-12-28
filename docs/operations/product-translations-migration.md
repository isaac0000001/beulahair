# Product SEO and translation schema — deployment procedure

This release uses the optional product SEO fields introduced in migration 013 and the additional product-language fields introduced in migration 014. Apply both migrations to the same Neon database used by the target Vercel environment before deploying the corresponding application code.

## Before deploying the code

1. Open the Beulahairs Neon project and confirm the database connection matches the Vercel environment being prepared.
2. Take or confirm a recent database backup/restore point.
3. Check whether migration 013 has already been applied. It adds `seo_title`, `seo_description`, `seo_focus_keyword`, `seo_keywords`, `seo_image_alt` and `seo_description_en` to `products`.
4. If migration 013 is not present, run the complete contents of `database/migrations/013_product_seo_metadata.sql`.
5. Run the complete contents of `database/migrations/014_product_language_translations.sql`.
6. Confirm all 16 columns exist on `products`: the six SEO columns above, plus `name_fr`, `name_de`, `name_it`, `name_pt`, `name_nl`, `description_fr`, `description_de`, `description_it`, `description_pt` and `description_nl`.
7. Run this verification query in the same SQL Editor tab:

```sql
SELECT column_name
FROM information_schema.columns
WHERE table_schema = current_schema()
  AND table_name = 'products'
  AND column_name IN (
    'seo_title', 'seo_description', 'seo_focus_keyword', 'seo_keywords',
    'seo_image_alt', 'seo_description_en',
    'name_fr', 'name_de', 'name_it', 'name_pt', 'name_nl',
    'description_fr', 'description_de', 'description_it',
    'description_pt', 'description_nl'
  )
ORDER BY column_name;
```

The query must return all 16 expected columns. If any are missing, do not deploy the code yet.

8. Only then merge and deploy the application code that reads and writes these columns.

## Behaviour and data safety

- Both migrations are additive and use `ADD COLUMN IF NOT EXISTS`; they do not overwrite existing product descriptions, names, prices, stock or slugs.
- New translation fields are optional. A blank additional-language translation falls back to the English product name or description on the storefront.
- Product creation and editing continue to require English and Spanish names, preserving the existing product validation rules.
- The admin editor stores additional-language content exactly as staff enter it. It does not silently generate or approve machine translations.
- SEO suggestions remain separate from factual product descriptions. The Merchant Center feed continues to use factual product data.
- This migration work does not change checkout, Stripe payment processing, order creation, inventory reservation, customer authentication or administrator authorization.

## Post-deployment verification

1. Open the admin dashboard and edit a test product.
2. Enter a short reviewed test translation in one additional language and save.
3. Switch the storefront language and confirm the translated product card and detail page display the saved text.
4. Confirm an untranslated language falls back to English and is not advertised as an indexable translated product page.
5. Check a product detail page's title, description, canonical URL and `hreflang` links.
6. Restore the original test product text after verification.

## Deployment gate

Do not merge or deploy the stacked SEO/localization changes until both migrations are verified in the target database and the latest Vercel preview build is successful. Keep production unchanged while the database and preview checks are pending.
