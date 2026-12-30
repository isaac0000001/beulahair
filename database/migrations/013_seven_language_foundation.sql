-- Beulahairs: additive database foundation for seven-language storefront and product SEO.
-- Existing EN/ES values remain valid. This migration does not translate content or change
-- application language behavior; it only permits the supported locale set and stores SEO fields.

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
  'Supported storefront locales: English, Spanish, French, German, Italian, Portuguese and Dutch.';
