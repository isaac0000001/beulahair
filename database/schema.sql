-- Beulahairs production database schema
-- Safe to run more than once. This creates tables and indexes only; it does not delete data.

CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  phone VARCHAR(40),
  country VARCHAR(80),
  password_hash TEXT NOT NULL,
  email_verified_at TIMESTAMPTZ,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'pending')),
  preferred_language VARCHAR(2) NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'es', 'fr', 'de', 'it', 'pt', 'nl')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE customers ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'admin' CHECK (role IN ('owner', 'admin', 'manager')),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  admin_user_id UUID REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT auth_sessions_one_owner CHECK (
    (customer_id IS NOT NULL AND admin_user_id IS NULL) OR
    (customer_id IS NULL AND admin_user_id IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(180) NOT NULL UNIQUE,
  name_en VARCHAR(180) NOT NULL,
  name_es VARCHAR(180) NOT NULL,
  description_en TEXT NOT NULL DEFAULT '',
  description_es TEXT NOT NULL DEFAULT '',
  category VARCHAR(40) NOT NULL CHECK (category IN ('wigs', 'human-hair', 'extensions', 'hair-care', 'accessories')),
  price_eur NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (price_eur >= 0),
  price_ngn NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (price_ngn >= 0),
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  seo_title VARCHAR(180),
  seo_description VARCHAR(160),
  seo_description_en VARCHAR(160),
  seo_focus_keyword VARCHAR(160),
  seo_keywords TEXT NOT NULL DEFAULT '',
  seo_image_alt VARCHAR(180),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number VARCHAR(40) NOT NULL UNIQUE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  customer_name VARCHAR(160) NOT NULL,
  customer_email VARCHAR(254) NOT NULL,
  customer_phone VARCHAR(40),
  delivery_address TEXT,
  country VARCHAR(80),
  currency CHAR(3) NOT NULL CHECK (currency IN ('EUR', 'NGN')),
  subtotal NUMERIC(14,2) NOT NULL CHECK (subtotal >= 0),
  discount_total NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
  total NUMERIC(14,2) NOT NULL CHECK (total >= 0),
  status VARCHAR(24) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled')),
  payment_status VARCHAR(20) NOT NULL DEFAULT 'not_paid' CHECK (payment_status IN ('not_paid', 'payment_arranged', 'paid', 'refunded')),
  customer_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(180) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(14,2) NOT NULL CHECK (unit_price >= 0),
  line_total NUMERIC(14,2) NOT NULL CHECK (line_total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  customer_name VARCHAR(160) NOT NULL,
  customer_email VARCHAR(254) NOT NULL,
  customer_phone VARCHAR(40) NOT NULL,
  country VARCHAR(80) NOT NULL,
  service VARCHAR(180) NOT NULL,
  appointment_at TIMESTAMPTZ NOT NULL,
  timezone VARCHAR(80) NOT NULL DEFAULT 'Europe/Madrid',
  notes TEXT,
  status VARCHAR(24) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS discounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(40) NOT NULL UNIQUE,
  description_en VARCHAR(240) NOT NULL DEFAULT '',
  description_es VARCHAR(240) NOT NULL DEFAULT '',
  discount_type VARCHAR(12) NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(12,2) NOT NULL CHECK (discount_value > 0),
  currency CHAR(3) CHECK (currency IN ('EUR', 'NGN')),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  usage_limit INTEGER CHECK (usage_limit IS NULL OR usage_limit > 0),
  times_used INTEGER NOT NULL DEFAULT 0 CHECK (times_used >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_admin_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id UUID,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_status ON customers(status);
CREATE INDEX IF NOT EXISTS idx_sessions_customer ON auth_sessions(customer_id);
CREATE INDEX IF NOT EXISTS idx_sessions_admin ON auth_sessions(admin_user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON auth_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_products_active_category ON products(is_active, category);
CREATE INDEX IF NOT EXISTS idx_orders_customer_created ON orders(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date_status ON appointments(appointment_at, status);
CREATE INDEX IF NOT EXISTS idx_discounts_active ON discounts(is_active, code);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

-- Automatically maintain updated_at for records that support editing.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'customers', 'admin_users', 'products', 'orders', 'appointments', 'discounts'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'trg_' || table_name || '_updated_at', table_name);
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      'trg_' || table_name || '_updated_at', table_name
    );
  END LOOP;
END;
$$;


-- Additional production tables for customer enquiries and email verification.
CREATE TABLE IF NOT EXISTS contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name VARCHAR(160) NOT NULL,
  customer_email VARCHAR(254) NOT NULL,
  customer_phone VARCHAR(40),
  topic VARCHAR(100) NOT NULL DEFAULT 'Other',
  message TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'read', 'replied', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_contact_messages_status_created
  ON contact_messages(status, created_at DESC);

CREATE TABLE IF NOT EXISTS email_verification_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_email_verification_customer
  ON email_verification_tokens(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_verification_expiry
  ON email_verification_tokens(expires_at);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_single_owner
  ON admin_users ((role)) WHERE role = 'owner';


-- The following idempotent migrations are also included so a fresh database
-- created from this file has the same objects as an upgraded production database.

-- BEGIN database/migrations/005_payments_and_supplier_payouts.sql
-- Beulahairs Worldpay customer payment foundation.
-- Stores provider references and masked card metadata only.
-- Never stores card numbers, CVV, bank account credentials, or API secrets.

CREATE TABLE IF NOT EXISTS payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  provider VARCHAR(20) NOT NULL CHECK (provider = 'worldpay'),
  provider_reference VARCHAR(180),
  idempotency_key VARCHAR(120) NOT NULL UNIQUE,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  currency CHAR(3) NOT NULL CHECK (currency = 'EUR'),
  status VARCHAR(24) NOT NULL DEFAULT 'created'
    CHECK (status IN ('created', 'pending', 'authorised', 'paid', 'failed', 'cancelled', 'refunded')),
  checkout_url TEXT,
  failure_code VARCHAR(100),
  failure_message TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT payment_provider_reference_unique UNIQUE (provider, provider_reference)
);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_order
  ON payment_transactions(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_status
  ON payment_transactions(status, created_at DESC);

CREATE TABLE IF NOT EXISTS customer_payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  provider VARCHAR(20) NOT NULL CHECK (provider = 'worldpay'),
  provider_token_reference VARCHAR(240) NOT NULL,
  card_brand VARCHAR(40),
  card_last_four CHAR(4) CHECK (card_last_four IS NULL OR card_last_four ~ '^[0-9]{4}$'),
  expiry_month SMALLINT CHECK (expiry_month IS NULL OR expiry_month BETWEEN 1 AND 12),
  expiry_year SMALLINT CHECK (expiry_year IS NULL OR expiry_year BETWEEN 2024 AND 2200),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider, provider_token_reference)
);

CREATE INDEX IF NOT EXISTS idx_customer_payment_methods_customer
  ON customer_payment_methods(customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS payment_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider VARCHAR(20) NOT NULL CHECK (provider = 'worldpay'),
  provider_event_id VARCHAR(240) NOT NULL,
  event_type VARCHAR(160) NOT NULL,
  payload_sha256 CHAR(64) NOT NULL,
  processing_status VARCHAR(20) NOT NULL DEFAULT 'received'
    CHECK (processing_status IN ('received', 'processed', 'ignored', 'failed')),
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  UNIQUE (provider, provider_event_id)
);

CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_status
  ON payment_webhook_events(processing_status, received_at);

DROP TRIGGER IF EXISTS trg_payment_transactions_updated_at ON payment_transactions;
CREATE TRIGGER trg_payment_transactions_updated_at
  BEFORE UPDATE ON payment_transactions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- END database/migrations/005_payments_and_supplier_payouts.sql

-- BEGIN database/migrations/009_order_stock_reservations.sql
-- Temporary inventory reservations for unpaid orders.
-- stock_quantity remains physical on-hand stock; reserved_stock is unavailable to other buyers.
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS reserved_stock INTEGER NOT NULL DEFAULT 0
  CHECK (reserved_stock >= 0 AND reserved_stock <= stock_quantity);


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

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  IF reservation.status = 'released' THEN
    RETURN TRUE;
  END IF;
  IF reservation.status <> 'reserved' THEN
    RETURN FALSE;
  END IF;

  FOR item IN
    SELECT product_id, quantity
    FROM jsonb_to_recordset(reservation.items)
      AS x(product_id UUID, quantity INTEGER)
    ORDER BY product_id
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

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  IF reservation.status = 'committed' THEN
    RETURN TRUE;
  END IF;
  IF reservation.status <> 'reserved' THEN
    RETURN FALSE;
  END IF;
  IF reservation.expires_at <= NOW() THEN
    PERFORM release_order_stock_reservation(p_order_id);
    UPDATE orders
    SET status = 'cancelled', payment_status = 'not_paid'
    WHERE id = p_order_id AND payment_status NOT IN ('paid', 'refunded');
    RETURN FALSE;
  END IF;

  FOR item IN
    SELECT product_id, quantity
    FROM jsonb_to_recordset(reservation.items)
      AS x(product_id UUID, quantity INTEGER)
    ORDER BY product_id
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

-- END database/migrations/009_order_stock_reservations.sql

-- BEGIN database/migrations/010_durable_api_rate_limits.sql
-- Durable, database-backed rate limits for authentication endpoints.
-- Store only SHA-256 bucket keys; never store raw email addresses or IP addresses.
CREATE TABLE IF NOT EXISTS api_rate_limits (
  bucket_key CHAR(64) PRIMARY KEY,
  window_started_at TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL CHECK (request_count >= 0),
  expires_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_rate_limits_expiry
  ON api_rate_limits(expires_at);

CREATE OR REPLACE FUNCTION cleanup_expired_api_rate_limits()
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  WITH expired AS (
    SELECT bucket_key
    FROM api_rate_limits
    WHERE expires_at < NOW() - INTERVAL '1 day'
    ORDER BY expires_at
    LIMIT 1000
  )
  DELETE FROM api_rate_limits r
  USING expired e
  WHERE r.bucket_key = e.bucket_key;

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

-- END database/migrations/010_durable_api_rate_limits.sql

-- BEGIN database/migrations/012_stripe_paypal_checkout.sql
-- Add Stripe as the active checkout provider while preserving historical Worldpay rows.
-- PayPal is accepted as a Stripe Checkout payment method; it is not a separate provider here.
ALTER TABLE payment_transactions
  DROP CONSTRAINT IF EXISTS payment_transactions_provider_check;
ALTER TABLE payment_transactions
  ADD CONSTRAINT payment_transactions_provider_check
  CHECK (provider IN ('worldpay', 'stripe'));

ALTER TABLE payment_webhook_events
  DROP CONSTRAINT IF EXISTS payment_webhook_events_provider_check;
ALTER TABLE payment_webhook_events
  ADD CONSTRAINT payment_webhook_events_provider_check
  CHECK (provider IN ('worldpay', 'stripe'));

CREATE INDEX IF NOT EXISTS idx_payment_transactions_stripe_reference
  ON payment_transactions(provider, provider_reference)
  WHERE provider = 'stripe';

CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_stripe_status
  ON payment_webhook_events(provider, processing_status, received_at)
  WHERE provider = 'stripe';

-- END database/migrations/012_stripe_paypal_checkout.sql

-- BEGIN database/migrations/013_product_seo_metadata.sql
-- Add optional administrator-controlled SEO metadata to product records.
-- Safe to run repeatedly; existing product descriptions and URLs remain unchanged.
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_title VARCHAR(180);
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_description VARCHAR(160);
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_focus_keyword VARCHAR(160);
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_keywords TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_image_alt VARCHAR(180);
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_description_en VARCHAR(160);

-- END database/migrations/013_product_seo_metadata.sql

-- BEGIN database/migrations/014_product_language_translations.sql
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

-- END database/migrations/014_product_language_translations.sql
