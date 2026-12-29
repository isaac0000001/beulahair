-- Measured packed parcel profiles used by DHL MyDHL API Rating.
-- Leave values NULL until each product has been physically measured.
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS package_weight_kg NUMERIC(10,3),
  ADD COLUMN IF NOT EXISTS package_length_cm INTEGER,
  ADD COLUMN IF NOT EXISTS package_width_cm INTEGER,
  ADD COLUMN IF NOT EXISTS package_height_cm INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_package_weight_positive') THEN
    ALTER TABLE products ADD CONSTRAINT products_package_weight_positive
      CHECK (package_weight_kg IS NULL OR package_weight_kg > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_package_dimensions_positive') THEN
    ALTER TABLE products ADD CONSTRAINT products_package_dimensions_positive
      CHECK (
        (package_length_cm IS NULL AND package_width_cm IS NULL AND package_height_cm IS NULL) OR
        (package_length_cm BETWEEN 1 AND 120 AND package_width_cm BETWEEN 1 AND 120 AND package_height_cm BETWEEN 1 AND 120)
      );
  END IF;
END $$;
