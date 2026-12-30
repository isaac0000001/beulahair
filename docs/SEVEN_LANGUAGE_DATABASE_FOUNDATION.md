# Seven-language database foundation

This migration is the database-only first step for the storefront's seven supported locales:
English (`en`), Spanish (`es`), French (`fr`), German (`de`), Italian (`it`),
Portuguese (`pt`) and Dutch (`nl`).

## What it changes

- Expands `customers.preferred_language` from the existing EN/ES constraint to the
  seven supported locale codes. Existing customer values are unchanged.
- Adds per-language product SEO title, description and image-alt fields for all seven
  locales. Existing product names, descriptions and generic SEO fields are preserved.
- Uses additive `ADD COLUMN IF NOT EXISTS` statements. It does not delete or rewrite
  product/customer data.

## What it does not do

This migration does not translate products, add a language switcher, localize every
storefront/admin page, or make the application ready to write new locale codes. Those
application changes and language-by-language QA must be completed separately.

## Validation and rollout

- The migration is based on a direct schema comparison: production currently has
  EN/ES-only customer preference validation and only the generic/English SEO fields;
  the staging branch already contains the seven-language product SEO columns.
- Apply only to an isolated Neon branch first, then verify the constraint and all 21
  localized SEO columns.
- Before production: obtain an independently restorable backup, verify the migration
  runner and rollback/recovery procedure, then obtain explicit owner approval.
- Do not deploy application code that writes FR/DE/IT/PT/NL customer preferences
  before this migration has been applied and verified.

## Rollback

Do not drop the new SEO columns; they are additive and may later contain translated
content. If the application must be rolled back before any non-EN/ES customer
preference is stored, the locale constraint can be narrowed to EN/ES. Once any
customer record uses another locale, first migrate those preferences to a supported
fallback (with an owner-approved data policy) before narrowing the constraint.
