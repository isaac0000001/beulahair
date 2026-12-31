-- Beulahairs seven-locale customer preference and localized product SEO foundation.
-- Safe to run once after backup review. Existing EN/ES customer preferences remain valid.
-- Product name/description columns for all seven locales already exist in the baseline schema.

ALTER TABLE customers
  DROP CONSTRAINT IF EXISTS customers_preferred_language_check;

ALTER TABLE customers
  ADD CONSTRAINT customers_preferred_language_check
  CHECK (preferred_language IN ('en', 'es', 'fr', 'de', 'it', 'pt', 'nl'));

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS seo_title_en varchar(200),
  ADD COLUMN IF NOT EXISTS seo_description_en varchar(320),
  ADD COLUMN IF NOT EXISTS seo_image_alt_en varchar(200),
  ADD COLUMN IF NOT EXISTS seo_title_es varchar(200),
  ADD COLUMN IF NOT EXISTS seo_description_es varchar(320),
  ADD COLUMN IF NOT EXISTS seo_image_alt_es varchar(200),
  ADD COLUMN IF NOT EXISTS seo_title_fr varchar(200),
  ADD COLUMN IF NOT EXISTS seo_description_fr varchar(320),
  ADD COLUMN IF NOT EXISTS seo_image_alt_fr varchar(200),
  ADD COLUMN IF NOT EXISTS seo_title_de varchar(200),
  ADD COLUMN IF NOT EXISTS seo_description_de varchar(320),
  ADD COLUMN IF NOT EXISTS seo_image_alt_de varchar(200),
  ADD COLUMN IF NOT EXISTS seo_title_it varchar(200),
  ADD COLUMN IF NOT EXISTS seo_description_it varchar(320),
  ADD COLUMN IF NOT EXISTS seo_image_alt_it varchar(200),
  ADD COLUMN IF NOT EXISTS seo_title_pt varchar(200),
  ADD COLUMN IF NOT EXISTS seo_description_pt varchar(320),
  ADD COLUMN IF NOT EXISTS seo_image_alt_pt varchar(200),
  ADD COLUMN IF NOT EXISTS seo_title_nl varchar(200),
  ADD COLUMN IF NOT EXISTS seo_description_nl varchar(320),
  ADD COLUMN IF NOT EXISTS seo_image_alt_nl varchar(200);

COMMENT ON CONSTRAINT customers_preferred_language_check ON customers IS
  'Supported Beulahairs storefront locales: en, es, fr, de, it, pt, nl.';
