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
