-- Idempotency log for Stripe webhook events (Boundary 1).
-- Before processing any event, the webhook handler checks this table.
-- If the event ID already exists, it returns 200 immediately without re-running
-- business logic — preventing double-orders or double-inventory updates on
-- Stripe's automatic delivery retries.

CREATE TABLE IF NOT EXISTS processed_webhook_events (
  stripe_event_id  TEXT        PRIMARY KEY,
  event_type       TEXT        NOT NULL,
  processed_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Row-level security: only service_role can read/write
ALTER TABLE processed_webhook_events ENABLE ROW LEVEL SECURITY;

-- Supabase-only role; skipped on plain Postgres / Neon (the app connects as the table owner).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE POLICY "service_role_all" ON processed_webhook_events
      FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
END $$;
