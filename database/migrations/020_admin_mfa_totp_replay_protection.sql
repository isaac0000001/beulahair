-- Persist the last accepted TOTP counter to prevent code replay.
-- Existing password-only administrators remain unaffected.
ALTER TABLE admin_users
  ADD COLUMN IF NOT EXISTS mfa_last_totp_step BIGINT;

ALTER TABLE admin_users
  DROP CONSTRAINT IF EXISTS admin_users_mfa_last_totp_step_nonnegative;

ALTER TABLE admin_users
  ADD CONSTRAINT admin_users_mfa_last_totp_step_nonnegative
  CHECK (mfa_last_totp_step IS NULL OR mfa_last_totp_step >= 0);
