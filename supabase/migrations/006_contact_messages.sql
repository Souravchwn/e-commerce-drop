-- Contact form messages. Kept even when owner email (Resend) is not configured,
-- so nothing sent through the site is lost.
CREATE TABLE IF NOT EXISTS contact_messages (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT        NOT NULL CHECK (char_length(name) <= 120),
  email       TEXT        NOT NULL CHECK (char_length(email) <= 254),
  topic       TEXT        NOT NULL DEFAULT 'general',
  message     TEXT        NOT NULL CHECK (char_length(message) <= 5000),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON contact_messages (created_at DESC);
