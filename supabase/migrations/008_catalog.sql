-- 008: catalogue in Postgres — replaces Sanity.
--
-- Pieces belong to a drop. The owner only chooses Published / Hidden; whether a
-- piece is "upcoming" or "live" follows from its drop's opening time, and
-- reserved / admin_hold / sold are set by checkout, the cron and the webhook.

CREATE TABLE IF NOT EXISTS categories (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT        NOT NULL CHECK (char_length(title) BETWEEN 1 AND 60),
  slug         TEXT        NOT NULL UNIQUE,
  description  TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS drops (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  number       INTEGER     NOT NULL UNIQUE CHECK (number > 0),
  title        TEXT        NOT NULL CHECK (char_length(title) BETWEEN 1 AND 60),
  slug         TEXT        NOT NULL UNIQUE,
  opens_at     TIMESTAMPTZ NOT NULL,
  summary      TEXT        CHECK (char_length(summary) <= 320),
  cover_url    TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id                 UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title              TEXT        NOT NULL CHECK (char_length(title) BETWEEN 2 AND 120),
  slug               TEXT        NOT NULL UNIQUE,
  description        TEXT        NOT NULL DEFAULT '',   -- paragraphs separated by blank lines
  images             JSONB       NOT NULL DEFAULT '[]', -- [{ "url": "...", "alt": "..." }], first = cover
  price              INTEGER     NOT NULL CHECK (price >= 500),  -- whole USD
  drop_id            UUID        REFERENCES drops(id) ON DELETE SET NULL,
  category_id        UUID        REFERENCES categories(id) ON DELETE SET NULL,
  published          BOOLEAN     NOT NULL DEFAULT false,
  -- 'available' = for sale once its drop opens; the rest are set by the system
  status             TEXT        NOT NULL DEFAULT 'available'
                     CHECK (status IN ('available', 'reserved', 'admin_hold', 'sold')),
  weight_grams       INTEGER,
  length_cm          NUMERIC(7,1),
  width_cm           NUMERIC(7,1),
  height_cm          NUMERIC(7,1),
  hs_code            TEXT,
  country_of_origin  TEXT        CHECK (country_of_origin ~ '^[A-Z]{2}$'),
  sort_order         INTEGER     NOT NULL DEFAULT 0,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_products_drop ON products (drop_id);

DROP TRIGGER IF EXISTS products_updated_at ON products;
CREATE TRIGGER products_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS drops_updated_at ON drops;
CREATE TRIGGER drops_updated_at BEFORE UPDATE ON drops
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- What the storefront reads: published pieces with the status shoppers see.
--   available + drop opened  → 'live'
--   available + not yet      → 'upcoming'
--   reserved / admin_hold / sold pass through (storefront hides the first two)
CREATE OR REPLACE VIEW catalog_products AS
SELECT
  p.*,
  d.opens_at AS drop_date,
  CASE
    WHEN p.status = 'available' AND d.opens_at IS NOT NULL AND d.opens_at <= now() THEN 'live'
    WHEN p.status = 'available' THEN 'upcoming'
    ELSE p.status
  END AS shop_status
FROM products p
LEFT JOIN drops d ON d.id = p.drop_id
WHERE p.published;

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE drops      ENABLE ROW LEVEL SECURITY;
ALTER TABLE products   ENABLE ROW LEVEL SECURITY;
