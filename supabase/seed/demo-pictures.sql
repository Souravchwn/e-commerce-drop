-- Demo pictures for development, from Wikimedia Commons (public domain and CC0 only).
-- Sets drop banners, category tiles and the home page picture slots. Non-destructive and
-- safe to re-run:  psql "$DATABASE_URL" -f supabase/seed/demo-pictures.sql
-- Replace these from /admin (drops, categories, site settings) with your own photography.
--
-- Sources (all on commons.wikimedia.org):
--   Louvre room 14 ............ File:Greek antiquities in the Louvre - Room 14.jpg (Public domain)
--   Qing vases (banner) ....... File:Qing Porcelain Vases 04.jpg (CC0)
--   Egyptian granite lion ..... File:Museum of Us - Ancient Egyptian granite lion statue 02.jpg (Public domain)
--   Roman glass vessels ....... File:Ancient Roman glass vessels from Cyprus, 1st-3rd centuries AD - C... (Public domain)
--   Qing vase (tile) .......... File:Qing Porcelain Vase.jpg (CC0)
--   Roman Mercury (tile) ...... File:Roman - Mercury - Walters 541482.jpg (Public domain)
--   Greek Aphrodite (tile) .... File:Greek - Aphrodite - Walters 2399.jpg (Public domain)
--   Black-figure amphora ...... File:Greek - Black-figure Amphora - Walters 4819.jpg (Public domain)
--   Head of a youth ........... File:Greek - Head of a Youth - Walters 23216.jpg (Public domain)
BEGIN;

UPDATE drops SET hero_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Greek_antiquities_in_the_Louvre_-_Room_14.jpg/1920px-Greek_antiquities_in_the_Louvre_-_Room_14.jpg' WHERE slug = 'drop-01-marble-bronze';
UPDATE drops SET hero_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/48/Qing_Porcelain_Vases_04.jpg/1920px-Qing_Porcelain_Vases_04.jpg'  WHERE slug = 'drop-02-clay-stone';

UPDATE categories SET image_url = 'https://upload.wikimedia.org/wikipedia/commons/4/44/Qing_Porcelain_Vase.jpg'    WHERE slug = 'asian-art';
UPDATE categories SET image_url = 'https://upload.wikimedia.org/wikipedia/commons/0/0a/Roman_-_Mercury_-_Walters_541482.jpg'   WHERE slug = 'bronzes';
UPDATE categories SET image_url = 'https://upload.wikimedia.org/wikipedia/commons/4/46/Greek_-_Aphrodite_-_Walters_2399.jpg' WHERE slug = 'classical-antiquities';

INSERT INTO site_settings (key, value) VALUES
  ('home.feature.image',     'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/Museum_of_Us_-_Ancient_Egyptian_granite_lion_statue_02.jpg/1920px-Museum_of_Us_-_Ancient_Egyptian_granite_lion_statue_02.jpg'),
  ('home.feature.title',     'Private sales'),
  ('home.feature.text',      'A selection of important works from our drops, available to buy without the wait.'),
  ('home.feature.linkLabel', 'Explore'),
  ('home.feature.linkHref',  '/collection'),
  ('home.consign.image',     'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/Ancient_Roman_glass_vessels_from_Cyprus%2C_1st-3rd_centuries_AD_-_Cesnola_Collection%2C_Harvard_Semitic_Museum_-_Cambridge%2C_MA_-_DSC06282.jpg/1920px-Ancient_Roman_glass_vessels_from_Cyprus%2C_1st-3rd_centuries_AD_-_Cesnola_Collection%2C_Harvard_Semitic_Museum_-_Cambridge%2C_MA_-_DSC06282.jpg'),
  ('auth.image',             'https://upload.wikimedia.org/wikipedia/commons/2/26/Greek_-_Black-figure_Amphora_-_Walters_4819.jpg'),
  ('about.image',            'https://upload.wikimedia.org/wikipedia/commons/4/46/Greek_-_Head_of_a_Youth_-_Walters_23216.jpg')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();

COMMIT;

-- Home page banner: a 17th-century etching of a collector's gallery
-- (Manfredo Settala's Wunderkammer, Milan; Rijksmuseum, CC0 via Wikimedia Commons).
-- Owners can replace it any time in /admin/settings.
INSERT INTO site_settings (key, value)
VALUES ('home.hero.image', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/Manfredo_Settala_Wunderkammer_in_Milan.jpg/3840px-Manfredo_Settala_Wunderkammer_in_Milan.jpg')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
