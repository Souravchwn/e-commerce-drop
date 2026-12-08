-- 010: site settings (owner-editable pictures and short texts) and category pictures.
--
-- site_settings is a plain key/value table. The keys the site understands are
-- listed in apps/storefront/lib/settings.ts; an empty or missing key means
-- "use the built-in fallback", so nothing breaks if a row is absent.
-- Categories get a picture and are shown on the home page when they have one.

CREATE TABLE IF NOT EXISTS site_settings (
  key         TEXT        PRIMARY KEY CHECK (char_length(key) BETWEEN 1 AND 60),
  value       TEXT        NOT NULL DEFAULT '' CHECK (char_length(value) <= 1000),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

ALTER TABLE categories ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Rebuild the storefront view so a lot knows its category (for the category rail and filter).
DROP VIEW IF EXISTS catalog_products;
CREATE VIEW catalog_products AS
SELECT
  p.*,
  d.opens_at AS drop_date,
  d.slug     AS drop_slug,
  d.title    AS drop_title,
  d.number   AS drop_number,
  d.format   AS drop_format,
  c.slug     AS category_slug,
  c.title    AS category_title,
  CASE
    WHEN p.status = 'available' AND d.opens_at IS NOT NULL AND d.opens_at <= now() THEN 'live'
    WHEN p.status = 'available' THEN 'upcoming'
    ELSE p.status
  END AS shop_status
FROM products p
LEFT JOIN drops d ON d.id = p.drop_id
LEFT JOIN categories c ON c.id = p.category_id
WHERE p.published;
