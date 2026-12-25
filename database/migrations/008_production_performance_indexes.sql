-- Beulahairs production query-performance indexes.
-- Safe and repeatable: indexes only; no customer or order data is modified.

CREATE INDEX IF NOT EXISTS idx_products_storefront_order
  ON products (is_active, is_featured DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_products_category_storefront_order
  ON products (category, is_featured DESC, created_at DESC)
  WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_orders_email_created
  ON orders (lower(customer_email), created_at DESC);

CREATE INDEX IF NOT EXISTS idx_appointments_customer_created
  ON appointments (customer_id, created_at DESC)
  WHERE customer_id IS NOT NULL;
