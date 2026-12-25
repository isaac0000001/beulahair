-- Temporary inventory reservations for unpaid orders.
-- stock_quantity remains physical on-hand stock; reserved_stock is unavailable to other buyers.
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS reserved_stock INTEGER NOT NULL DEFAULT 0
  CHECK (reserved_stock >= 0);

DO $
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_reserved_stock_not_above_stock'
  ) THEN
    ALTER TABLE products
      ADD CONSTRAINT products_reserved_stock_not_above_stock
      CHECK (reserved_stock <= stock_quantity);
  END IF;
END;
$;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS inventory_review_required BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS order_stock_reservations (
  order_id UUID PRIMARY KEY REFERENCES orders(id) ON DELETE RESTRICT,
  items JSONB NOT NULL CHECK (jsonb_typeof(items) = 'array'),
  status VARCHAR(16) NOT NULL DEFAULT 'reserved'
    CHECK (status IN ('reserved', 'committed', 'released')),
  expires_at TIMESTAMPTZ NOT NULL,
  committed_at TIMESTAMPTZ,
  released_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_stock_reservations_expiry
  ON order_stock_reservations(status, expires_at);

CREATE OR REPLACE FUNCTION release_order_stock_reservation(p_order_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  reservation order_stock_reservations%ROWTYPE;
  item RECORD;
BEGIN
  SELECT * INTO reservation
  FROM order_stock_reservations
  WHERE order_id = p_order_id
  FOR UPDATE;

  IF NOT FOUND OR reservation.status <> 'reserved' THEN
    RETURN FALSE;
  END IF;

  FOR item IN
    SELECT product_id, quantity
    FROM jsonb_to_recordset(reservation.items)
      AS x(product_id UUID, quantity INTEGER)
  LOOP
    UPDATE products
    SET reserved_stock = reserved_stock - item.quantity
    WHERE id = item.product_id AND reserved_stock >= item.quantity;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Inventory reservation counter is inconsistent for product %', item.product_id;
    END IF;
  END LOOP;

  UPDATE order_stock_reservations
  SET status = 'released', released_at = NOW(), updated_at = NOW()
  WHERE order_id = p_order_id;

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION commit_order_stock_reservation(p_order_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  reservation order_stock_reservations%ROWTYPE;
  item RECORD;
BEGIN
  SELECT * INTO reservation
  FROM order_stock_reservations
  WHERE order_id = p_order_id
  FOR UPDATE;

  IF NOT FOUND OR reservation.status <> 'reserved' THEN
    RETURN FALSE;
  END IF;

  FOR item IN
    SELECT product_id, quantity
    FROM jsonb_to_recordset(reservation.items)
      AS x(product_id UUID, quantity INTEGER)
  LOOP
    UPDATE products
    SET stock_quantity = stock_quantity - item.quantity,
        reserved_stock = reserved_stock - item.quantity
    WHERE id = item.product_id
      AND stock_quantity >= item.quantity
      AND reserved_stock >= item.quantity;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Reserved inventory cannot be committed for product %', item.product_id;
    END IF;
  END LOOP;

  UPDATE order_stock_reservations
  SET status = 'committed', committed_at = NOW(), updated_at = NOW()
  WHERE order_id = p_order_id;

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION release_expired_order_stock_reservations()
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  reservation_id UUID;
  released_count INTEGER := 0;
BEGIN
  FOR reservation_id IN
    SELECT order_id
    FROM order_stock_reservations
    WHERE status = 'reserved' AND expires_at <= NOW()
    ORDER BY expires_at
    FOR UPDATE SKIP LOCKED
  LOOP
    IF release_order_stock_reservation(reservation_id) THEN
      released_count := released_count + 1;
      UPDATE orders
      SET status = 'cancelled', payment_status = 'not_paid'
      WHERE id = reservation_id AND payment_status NOT IN ('paid', 'refunded');
      UPDATE payment_transactions
      SET status = 'cancelled', failure_code = 'reservation_expired',
          failure_message = 'Inventory reservation expired before payment completed'
      WHERE order_id = reservation_id AND status IN ('created', 'pending', 'authorised');
    END IF;
  END LOOP;

  RETURN released_count;
END;
$$;
