-- Add optional administrator-controlled SEO metadata to product records.
-- Safe to run repeatedly; existing product descriptions and URLs remain unchanged.
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_title VARCHAR(180);
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_description VARCHAR(160);
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_focus_keyword VARCHAR(160);
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_keywords TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_image_alt VARCHAR(180);
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_description_en VARCHAR(160);
