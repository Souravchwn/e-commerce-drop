-- Catalogue detail for the demo pieces: lot numbers, period, medium, maker, estimates.
-- Non-destructive (UPDATEs only), safe to re-run. Apply after 009_sale_model.sql
-- and demo-catalog.sql:  psql "$DATABASE_URL" -f supabase/seed/demo-catalog-details.sql
-- Estimates are demo figures. Replace with your own when you load real inventory.
BEGIN;

-- Lot numbers follow the order in each drop.
UPDATE products p
   SET lot_number = n.rn
  FROM (SELECT id, row_number() OVER (PARTITION BY drop_id ORDER BY sort_order, created_at) AS rn
          FROM products WHERE drop_id IS NOT NULL) n
 WHERE p.id = n.id AND p.lot_number IS NULL;

UPDATE products SET maker = 'Lysippos', maker_dates = 'attributed', period = 'Roman, 1st or 2nd century CE', medium = 'Marble'
 WHERE slug = 'marble-head-of-herakles';
UPDATE products SET period = 'Roman, 1st or 2nd century CE', medium = 'Marble' WHERE slug = 'marble-torso-of-aphrodite';
UPDATE products SET period = 'Roman, 1st to 2nd century CE', medium = 'Bronze' WHERE slug IN ('bronze-statuette-of-bull', 'bronze-statuette-of-cupid');
UPDATE products SET period = 'Japan, 18th century', medium = 'Wood' WHERE slug = 'netsuke';

UPDATE products SET estimate_low = 4000, estimate_high = 6000,
       condition_report = 'Surface wear and light weathering consistent with age. No restoration noted. Mounted on a later base.'
 WHERE slug = 'marble-head-of-herakles';
UPDATE products SET estimate_low = 8000, estimate_high = 12000 WHERE slug = 'marble-torso-of-aphrodite';

COMMIT;
