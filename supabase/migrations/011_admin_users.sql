-- 011: owner accounts for /admin.
--
-- Each person who runs the gallery gets an email + password login (scrypt, the
-- same format as customers). Sessions are random tokens; only their SHA-256 is
-- stored. ADMIN_PASSWORD in the environment still works as a break-glass login.

CREATE TABLE IF NOT EXISTS admin_users (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  email          TEXT        NOT NULL CHECK (char_length(email) <= 254),
  name           TEXT        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  password_hash  TEXT        NOT NULL,             -- scrypt$N$r$p$salt$hash
  last_login_at  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users (lower(email));

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash   TEXT        PRIMARY KEY,
  admin_id     UUID        NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at   TIMESTAMPTZ NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin ON admin_sessions (admin_id);

ALTER TABLE admin_users    ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;
