-- DHL quotation metadata for European manual-payment orders.
-- Safe to apply more than once; existing order records remain unchanged.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS shipping_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (shipping_amount >= 0),
  ADD COLUMN IF NOT EXISTS shipping_provider VARCHAR(40),
  ADD COLUMN IF NOT EXISTS shipping_service VARCHAR(120),
  ADD COLUMN IF NOT EXISTS shipping_status VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (shipping_status IN ('pending', 'quoted', 'manual_quote_required')),
  ADD COLUMN IF NOT EXISTS shipping_quote_id VARCHAR(120),
  ADD COLUMN IF NOT EXISTS delivery_postal_code VARCHAR(24),
  ADD COLUMN IF NOT EXISTS delivery_city VARCHAR(120);

CREATE INDEX IF NOT EXISTS idx_orders_shipping_status_created
  ON orders(shipping_status, created_at DESC);
