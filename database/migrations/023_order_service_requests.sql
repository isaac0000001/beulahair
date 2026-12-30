-- Additive returns, exchanges and replacement request workflow.
-- Customer requests are recorded for administrator review; this migration does not
-- issue refunds, create replacement orders, or alter existing order/payment states.

CREATE TABLE IF NOT EXISTS order_service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  order_item_id uuid NULL REFERENCES order_items(id) ON DELETE SET NULL,
  customer_email varchar(254) NOT NULL,
  request_type varchar(20) NOT NULL
    CHECK (request_type IN ('return', 'exchange', 'replacement')),
  reason varchar(80) NOT NULL,
  requested_quantity integer NULL CHECK (requested_quantity IS NULL OR requested_quantity > 0),
  customer_notes text NOT NULL DEFAULT '',
  status varchar(24) NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'under_review', 'awaiting_customer', 'approved', 'rejected', 'received', 'processing', 'completed', 'cancelled')),
  resolution varchar(24) NULL
    CHECK (resolution IS NULL OR resolution IN ('refund', 'exchange', 'replacement', 'store_credit', 'no_refund')),
  admin_notes text NOT NULL DEFAULT '',
  reviewed_by uuid NULL REFERENCES admin_users(id) ON DELETE SET NULL,
  reviewed_at timestamptz NULL,
  completed_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_service_requests_order
  ON order_service_requests (order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_service_requests_status
  ON order_service_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_service_requests_email
  ON order_service_requests (lower(customer_email), created_at DESC);
