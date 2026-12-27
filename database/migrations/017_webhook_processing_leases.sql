-- Make Stripe webhook event claiming safe under concurrent deliveries.
-- A short processing lease permits recovery if a worker crashes mid-event.
ALTER TABLE payment_webhook_events
  ADD COLUMN IF NOT EXISTS processing_started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS processing_attempts INTEGER NOT NULL DEFAULT 0
    CHECK (processing_attempts >= 0);

ALTER TABLE payment_webhook_events
  DROP CONSTRAINT IF EXISTS payment_webhook_events_processing_status_check;

ALTER TABLE payment_webhook_events
  ADD CONSTRAINT payment_webhook_events_processing_status_check
  CHECK (processing_status IN ('received', 'processing', 'processed', 'ignored', 'failed'));

CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_processing_lease
  ON payment_webhook_events(processing_status, processing_started_at)
  WHERE processing_status = 'processing';
