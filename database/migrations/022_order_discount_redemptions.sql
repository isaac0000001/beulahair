-- Beulahairs: persist the exact promotion applied to an order.
-- Additive only: existing orders and discount definitions remain unchanged.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS discount_id uuid NULL REFERENCES discounts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS discount_code varchar(40) NULL;

CREATE TABLE IF NOT EXISTS discount_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  discount_id uuid NOT NULL REFERENCES discounts(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  code_snapshot varchar(40) NOT NULL,
  currency char(3) NOT NULL,
  subtotal numeric NOT NULL CHECK (subtotal >= 0),
  discount_amount numeric NOT NULL CHECK (discount_amount >= 0),
  redeemed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_discount_redemptions_discount_date
  ON discount_redemptions (discount_id, redeemed_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_discount_code
  ON orders (discount_code) WHERE discount_code IS NOT NULL;
