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
