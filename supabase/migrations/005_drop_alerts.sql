-- Drop alert sign-ups: people who want an email before each drop opens.
-- One row per address (case-insensitive). Re-subscribing clears unsubscribed_at.
CREATE TABLE IF NOT EXISTS drop_alert_subscribers (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  email            TEXT        NOT NULL CHECK (char_length(email) <= 254),
  source           TEXT        NOT NULL DEFAULT 'alerts_page',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  unsubscribed_at  TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_drop_alert_subscribers_email
  ON drop_alert_subscribers (lower(email));
