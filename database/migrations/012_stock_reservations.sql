-- 012: 24-hour unpaid stock reservations for the manual WhatsApp payment flow.
-- Inventory is deducted atomically when an order is created. This table records
-- the hold so expiry, manual payment confirmation and cancellation are idempotent.
CREATE TABLE IF NOT EXISTS stock_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  status VARCHAR(16) NOT NULL DEFAULT 'reserved'
    CHECK (status IN ('reserved', 'committed', 'released', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (order_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_stock_reservations_expiry
  ON stock_reservations (status, expires_at)
  WHERE status = 'reserved';

CREATE INDEX IF NOT EXISTS idx_stock_reservations_order
  ON stock_reservations (order_id, status);

DROP TRIGGER IF EXISTS trg_stock_reservations_updated_at ON stock_reservations;
CREATE TRIGGER trg_stock_reservations_updated_at
  BEFORE UPDATE ON stock_reservations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
