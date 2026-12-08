-- 007: orders, customer accounts and sessions — replaces Medusa.
--
-- Stripe stays the financial source of truth. An order row is written by the
-- Stripe webhook after the piece has been claimed in product_reservations, so
-- the double-sell guarantee (unique partial index) is unchanged.

-- ── Customers ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  email          TEXT        NOT NULL CHECK (char_length(email) <= 254),
  password_hash  TEXT        NOT NULL,             -- scrypt$N$r$p$salt$hash
  first_name     TEXT        CHECK (char_length(first_name) <= 80),
  last_name      TEXT        CHECK (char_length(last_name) <= 80),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_email ON customers (lower(email));

-- Session tokens are random; only their SHA-256 is stored.
CREATE TABLE IF NOT EXISTS customer_sessions (
  token_hash   TEXT        PRIMARY KEY,
  customer_id  UUID        NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  expires_at   TIMESTAMPTZ NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_customer_sessions_customer ON customer_sessions (customer_id);

-- Login throttling for customer and owner sign-in.
CREATE TABLE IF NOT EXISTS auth_attempts (
  id          BIGSERIAL   PRIMARY KEY,
  scope       TEXT        NOT NULL,                -- 'customer' | 'admin'
  email       TEXT,
  ip          TEXT,
  success     BOOLEAN     NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_email ON auth_attempts (scope, lower(email), created_at);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_ip    ON auth_attempts (scope, ip, created_at);

-- ── Orders ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  number           BIGSERIAL   UNIQUE,              -- human order number (#1001…)
  stripe_pi_id     TEXT        NOT NULL UNIQUE,     -- one order per payment (idempotent webhook)
  product_id       TEXT        NOT NULL,            -- Sanity document _id
  product_title    TEXT        NOT NULL,
  product_slug     TEXT,
  amount_cents     INTEGER     NOT NULL CHECK (amount_cents >= 0),
  currency         TEXT        NOT NULL DEFAULT 'usd',
  tier             TEXT        NOT NULL CHECK (tier IN ('card', 'wire')),
  customer_id      UUID        REFERENCES customers(id) ON DELETE SET NULL,
  customer_email   TEXT,
  customer_name    TEXT,
  shipping_address JSONB,
  status           TEXT        NOT NULL DEFAULT 'paid'
                   CHECK (status IN ('paid', 'shipped', 'delivered', 'refunded')),
  tracking         TEXT,
  shipped_at       TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER SEQUENCE IF EXISTS orders_number_seq RESTART WITH 1001;
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_created  ON orders (created_at DESC);

DROP TRIGGER IF EXISTS orders_updated_at ON orders;
CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Everything above is server-only (service role / direct connection).
ALTER TABLE customers          ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_sessions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE auth_attempts      ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders             ENABLE ROW LEVEL SECURITY;
ALTER TABLE drop_alert_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages   ENABLE ROW LEVEL SECURITY;
