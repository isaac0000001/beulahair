-- Add Alipay+ as a Worldpay alternative payment method.
-- Additive migration: existing card transactions remain payment_method='card'.
ALTER TABLE payment_transactions
  ADD COLUMN IF NOT EXISTS payment_method VARCHAR(30) NOT NULL DEFAULT 'card';
ALTER TABLE payment_transactions
  ALTER COLUMN provider_reference TYPE VARCHAR(600);
ALTER TABLE payment_transactions
  DROP CONSTRAINT IF EXISTS payment_transactions_payment_method_check;
ALTER TABLE payment_transactions
  ADD CONSTRAINT payment_transactions_payment_method_check
  CHECK (payment_method IN ('card', 'alipay_plus'));
CREATE INDEX IF NOT EXISTS idx_payment_transactions_method_status
  ON payment_transactions(payment_method, status, created_at DESC);
