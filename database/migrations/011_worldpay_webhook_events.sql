-- Durable, idempotent event log for verified Worldpay webhook deliveries.
CREATE TABLE IF NOT EXISTS payment_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider VARCHAR(32) NOT NULL,
  provider_event_id VARCHAR(240) NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  payload_sha256 CHAR(64) NOT NULL
    CHECK (payload_sha256 ~ '^[0-9a-f]{64}$'),
  processing_status VARCHAR(16) NOT NULL DEFAULT 'received'
    CHECK (processing_status IN ('received', 'processed', 'ignored', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  CONSTRAINT uq_payment_webhook_provider_event
    UNIQUE (provider, provider_event_id)
);

CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_status_created
  ON payment_webhook_events(processing_status, created_at);
