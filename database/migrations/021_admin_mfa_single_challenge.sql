-- Keep at most one live login challenge per administrator.
-- Challenges are short-lived authentication state, so older duplicates can be safely invalidated.
WITH ranked AS (
  SELECT id,
    ROW_NUMBER() OVER (
      PARTITION BY admin_user_id
      ORDER BY created_at DESC, id DESC
    ) AS position
  FROM admin_mfa_challenges
)
DELETE FROM admin_mfa_challenges challenge
USING ranked
WHERE challenge.id = ranked.id
  AND ranked.position > 1;

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_mfa_one_challenge_per_admin
  ON admin_mfa_challenges(admin_user_id);
