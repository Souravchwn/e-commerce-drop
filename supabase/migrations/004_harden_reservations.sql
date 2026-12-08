-- 004: hardening
--
-- 1. Remove anon read access. product_reservations holds buyer emails and cart
--    IDs; nothing in the app reads it with the anon key.
DROP POLICY IF EXISTS "anon_read_status" ON product_reservations;

-- 2. Track the requesting IP for wire holds so /api/wire-intent can rate-limit
--    reservation spam (one bot locking every ≥ $5k piece).
ALTER TABLE product_reservations
  ADD COLUMN IF NOT EXISTS client_ip TEXT;

CREATE INDEX IF NOT EXISTS idx_reservations_email_created
  ON product_reservations (lower(customer_email), created_at);

CREATE INDEX IF NOT EXISTS idx_reservations_ip_created
  ON product_reservations (client_ip, created_at);

-- 3. One reservation row per PaymentIntent. Card sales now also write a
--    'completed' row at webhook time; this makes the webhook's claim idempotent.
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservations_stripe_pi_unique
  ON product_reservations (stripe_pi_id)
  WHERE stripe_pi_id IS NOT NULL;
