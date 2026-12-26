# Product translation fields — deployment procedure

This change adds optional French, German, Italian, Portuguese and Dutch product names and descriptions.

## Before deploying the code

1. Open the Beulahairs Neon project and select the database used by the Vercel production environment.
2. Take or confirm a recent database backup/restore point.
3. Open the Neon SQL Editor.
4. Run the complete contents of `database/migrations/014_product_language_translations.sql`.
5. Confirm that the following columns exist on `products`: `name_fr`, `name_de`, `name_it`, `name_pt`, `name_nl`, `description_fr`, `description_de`, `description_it`, `description_pt`, and `description_nl`.
6. Only then merge and deploy the application code that reads and writes those columns.

## Behaviour and data safety

- The migration is additive and uses `ADD COLUMN IF NOT EXISTS`; it does not overwrite existing English or Spanish content.
- New translation fields are optional. A blank translation falls back to the English product name or description on the storefront.
- Product creation and editing continue to require English and Spanish names, preserving the existing product validation rules.
- The admin editor stores the additional languages exactly as staff enter them. It does not silently generate or approve machine translations.
- This migration does not change prices, inventory, reserved stock, orders, checkout, Stripe, customer authentication, or administrator permissions.

## Post-deployment verification

1. Open the admin dashboard and edit a test product.
2. Enter a short reviewed test translation in one additional language and save.
3. Switch the storefront language and confirm the translated product card and detail page display the saved text.
4. Confirm an untranslated language falls back to English.
5. Restore the original test product text after verification.
