-- Add editable product names and descriptions for all supported storefront languages.
-- Existing English and Spanish values remain unchanged; new translations are optional.
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS name_fr VARCHAR(180),
  ADD COLUMN IF NOT EXISTS name_de VARCHAR(180),
  ADD COLUMN IF NOT EXISTS name_it VARCHAR(180),
  ADD COLUMN IF NOT EXISTS name_pt VARCHAR(180),
  ADD COLUMN IF NOT EXISTS name_nl VARCHAR(180),
  ADD COLUMN IF NOT EXISTS description_fr TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description_de TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description_it TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description_pt TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description_nl TEXT NOT NULL DEFAULT '';
