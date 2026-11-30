#!/bin/sh
# Runs once, on first start of an empty Postgres volume.
# To re-run: docker compose down -v && docker compose up -d
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<'SQL'
CREATE DATABASE medusa;
CREATE DATABASE gallery;
-- The migrations reference Supabase's built-in roles in RLS policies.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')         THEN CREATE ROLE anon NOLOGIN;         END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
END $$;
SQL

for f in $(ls /migrations/*.sql | sort); do
  echo "applying $f"
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname gallery -f "$f"
done
