-- Add localized product SEO metadata for all seven storefront languages.
-- Existing SEO columns remain available for backwards compatibility.
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS seo_title_en VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_description_en VARCHAR(160),
  ADD COLUMN IF NOT EXISTS seo_image_alt_en VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_title_es VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_description_es VARCHAR(160),
  ADD COLUMN IF NOT EXISTS seo_image_alt_es VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_title_fr VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_description_fr VARCHAR(160),
  ADD COLUMN IF NOT EXISTS seo_image_alt_fr VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_title_de VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_description_de VARCHAR(160),
  ADD COLUMN IF NOT EXISTS seo_image_alt_de VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_title_it VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_description_it VARCHAR(160),
  ADD COLUMN IF NOT EXISTS seo_image_alt_it VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_title_pt VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_description_pt VARCHAR(160),
  ADD COLUMN IF NOT EXISTS seo_image_alt_pt VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_title_nl VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_description_nl VARCHAR(160),
  ADD COLUMN IF NOT EXISTS seo_image_alt_nl VARCHAR(180);

-- Keep legacy Spanish metadata available to the new localized fields.
UPDATE products
SET seo_title_es = COALESCE(seo_title_es, seo_title),
    seo_description_es = COALESCE(seo_description_es, seo_description),
    seo_image_alt_es = COALESCE(seo_image_alt_es, seo_image_alt),
    seo_title_en = COALESCE(seo_title_en, LEFT(name_en || ' | Beulahairs', 180)),
    seo_image_alt_en = COALESCE(seo_image_alt_en, LEFT(name_en, 180));
