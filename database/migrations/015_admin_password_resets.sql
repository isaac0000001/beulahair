-- Administrator password-reset tokens.
-- Additive only; password reset records are short-lived and contain token hashes, never raw tokens.
CREATE TABLE IF NOT EXISTS admin_password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_password_resets_expiry
  ON admin_password_resets(expires_at);

CREATE INDEX IF NOT EXISTS idx_admin_password_resets_admin_created
  ON admin_password_resets(admin_user_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_single_owner
  ON admin_users ((role)) WHERE role = 'owner';
