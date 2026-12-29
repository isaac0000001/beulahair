-- Measured packed parcel profiles used by DHL MyDHL API Rating.
-- Leave values NULL until each product has been physically measured.
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS package_weight_kg NUMERIC(10,3),
  ADD COLUMN IF NOT EXISTS package_length_cm INTEGER,
  ADD COLUMN IF NOT EXISTS package_width_cm INTEGER,
  ADD COLUMN IF NOT EXISTS package_height_cm INTEGER;
