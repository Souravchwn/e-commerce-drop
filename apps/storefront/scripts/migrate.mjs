// Applies supabase/migrations/*.sql, in order, to the database in DATABASE_URL. Each file runs once.
//
//   pnpm db:migrate -- --env .env.production   reads the variables from that file first
//   pnpm db:migrate -- --baseline              marks every file as applied without running it
//                                              (for a database that was set up by hand before this script)
//
// Prefers DATABASE_URL_UNPOOLED / POSTGRES_URL_NON_POOLING (Neon's direct connection) for DDL.
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { flag, connect } from './_db.mjs'

const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../../../supabase/migrations')
const files = readdirSync(dir).filter((f) => /^\d+.*\.sql$/.test(f)).sort()
const client = await connect()
console.log(`${files.length} migration files`)

try {
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`)
  const done = new Set((await client.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name))

  if (!done.size && !flag('--baseline')) {
    const hit = await client.query(`SELECT to_regclass('public.products') AS t, to_regclass('public.product_reservations') AS r`)
    if (hit.rows[0].t || hit.rows[0].r) {
      console.error('This database already has shop tables but no migration history.\n' +
        'If it is already up to date, run again with --baseline. Otherwise start from an empty database.')
      process.exit(1)
    }
  }

  let ran = 0
  for (const f of files) {
    if (done.has(f)) continue
    if (flag('--baseline')) {
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [f])
      console.log(`  marked  ${f}`)
      continue
    }
    process.stdout.write(`  running ${f} ... `)
    try {
      await client.query('BEGIN')
      await client.query(readFileSync(join(dir, f), 'utf8'))
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [f])
      await client.query('COMMIT')
      console.log('ok')
      ran++
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {})
      console.log('FAILED')
      console.error(`\n${f}: ${err.message}`)
      process.exit(1)
    }
  }
  console.log(ran ? `Done. ${ran} migration(s) applied.` : 'Nothing to do. The database is up to date.')
} finally {
  await client.end()
}
