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
