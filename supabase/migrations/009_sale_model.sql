-- 009: sale model — catalogue detail and an auction-ready sale format.
--
-- Adds the descriptive fields a lot page needs (lot number, maker, medium,
-- estimate, provenance, condition) and a per-drop sale format. No bidding yet:
-- 'auction' is reserved for phase 2 and nothing on the storefront sells it.
-- Statuses, reservations, orders and the price floor are deliberately untouched.

ALTER TABLE drops
  ADD COLUMN IF NOT EXISTS format   TEXT NOT NULL DEFAULT 'fixed_price',
  ADD COLUMN IF NOT EXISTS hero_url TEXT;

ALTER TABLE drops DROP CONSTRAINT IF EXISTS drops_format_check;
ALTER TABLE drops ADD CONSTRAINT drops_format_check
  CHECK (format IN ('fixed_price', 'auction'));

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS lot_number       INTEGER,
  ADD COLUMN IF NOT EXISTS maker            TEXT,
  ADD COLUMN IF NOT EXISTS maker_dates      TEXT,
  ADD COLUMN IF NOT EXISTS period           TEXT,
  ADD COLUMN IF NOT EXISTS medium           TEXT,
  ADD COLUMN IF NOT EXISTS provenance       TEXT,
  ADD COLUMN IF NOT EXISTS condition_report TEXT,
  ADD COLUMN IF NOT EXISTS estimate_low     INTEGER,
  ADD COLUMN IF NOT EXISTS estimate_high    INTEGER;

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_lot_number_check;
ALTER TABLE products ADD CONSTRAINT products_lot_number_check
  CHECK (lot_number IS NULL OR lot_number > 0);

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_estimate_check;
ALTER TABLE products ADD CONSTRAINT products_estimate_check
  CHECK (
    (estimate_low IS NULL AND estimate_high IS NULL)
    OR (estimate_low IS NOT NULL AND estimate_high IS NOT NULL
        AND estimate_low > 0 AND estimate_low <= estimate_high)
  );

-- One lot number per drop (pieces without a drop or number are not constrained).
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_drop_lot
  ON products (drop_id, lot_number)
  WHERE drop_id IS NOT NULL AND lot_number IS NOT NULL;

-- The view was created with `p.*`, which Postgres expands once, so it has to be
-- rebuilt to expose the new columns. It also carries the drop's slug, title and
-- format so a lot can link back to its sale without a second query.
DROP VIEW IF EXISTS catalog_products;
CREATE VIEW catalog_products AS
SELECT
  p.*,
  d.opens_at AS drop_date,
  d.slug     AS drop_slug,
  d.title    AS drop_title,
  d.number   AS drop_number,
  d.format   AS drop_format,
  CASE
    WHEN p.status = 'available' AND d.opens_at IS NOT NULL AND d.opens_at <= now() THEN 'live'
    WHEN p.status = 'available' THEN 'upcoming'
    ELSE p.status
  END AS shop_status
FROM products p
LEFT JOIN drops d ON d.id = p.drop_id
WHERE p.published;
