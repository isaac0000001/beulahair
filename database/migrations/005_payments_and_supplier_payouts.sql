-- Beulahairs payment and supplier payout foundation.
-- This migration stores provider references and masked card metadata only.
-- It never stores card numbers, CVV, bank account credentials, or API secrets.

CREATE TABLE IF NOT EXISTS payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  provider VARCHAR(20) NOT NULL CHECK (provider IN ('worldpay')),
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
  provider VARCHAR(20) NOT NULL CHECK (provider IN ('worldpay', 'airwallex')),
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

CREATE TABLE IF NOT EXISTS suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name VARCHAR(200) NOT NULL,
  entity_type VARCHAR(12) NOT NULL CHECK (entity_type IN ('personal', 'company')),
  country_code CHAR(2) NOT NULL,
  contact_email VARCHAR(254),
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'verified', 'suspended')),
  airwallex_beneficiary_id VARCHAR(180),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (airwallex_beneficiary_id)
);

CREATE INDEX IF NOT EXISTS idx_suppliers_status
  ON suppliers(status, country_code);

CREATE TABLE IF NOT EXISTS supplier_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
  provider VARCHAR(20) NOT NULL DEFAULT 'airwallex' CHECK (provider = 'airwallex'),
  provider_transfer_id VARCHAR(180) UNIQUE,
  idempotency_key VARCHAR(120) NOT NULL UNIQUE,
  invoice_reference VARCHAR(120) NOT NULL,
  source_amount NUMERIC(14,2) NOT NULL CHECK (source_amount > 0),
  source_currency CHAR(3) NOT NULL CHECK (source_currency IN ('EUR', 'USD', 'GBP')),
  target_amount NUMERIC(14,2) CHECK (target_amount IS NULL OR target_amount > 0),
  target_currency CHAR(3) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'pending_approval', 'approved', 'processing', 'completed', 'failed', 'rejected', 'cancelled')),
  requested_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  failure_code VARCHAR(100),
  failure_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (requested_by IS NULL OR approved_by IS NULL OR requested_by <> approved_by)
);

CREATE INDEX IF NOT EXISTS idx_supplier_payouts_supplier
  ON supplier_payouts(supplier_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_supplier_payouts_status
  ON supplier_payouts(status, created_at DESC);

DROP TRIGGER IF EXISTS trg_payment_transactions_updated_at ON payment_transactions;
CREATE TRIGGER trg_payment_transactions_updated_at
  BEFORE UPDATE ON payment_transactions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON suppliers;
CREATE TRIGGER trg_suppliers_updated_at
  BEFORE UPDATE ON suppliers
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_supplier_payouts_updated_at ON supplier_payouts;
CREATE TRIGGER trg_supplier_payouts_updated_at
  BEFORE UPDATE ON supplier_payouts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
