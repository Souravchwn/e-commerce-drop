// Applies supabase/migrations/*.sql, in order, to the database in DATABASE_URL. Each file runs once.
//
//   pnpm db:migrate                      uses DATABASE_URL (or POSTGRES_URL) from the environment
//   pnpm db:migrate -- --env .env.production   reads the variables from that file first
//   pnpm db:migrate -- --baseline        marks every file as applied without running it
//                                        (for a database that was set up by hand before this script)
//
// Prefers DATABASE_URL_UNPOOLED / POSTGRES_URL_NON_POOLING (Neon's direct connection) for DDL.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const here = dirname(fileURLToPath(import.meta.url))
const dir = resolve(here, '../../../supabase/migrations')
const args = process.argv.slice(2)

const envIdx = args.indexOf('--env')
if (envIdx !== -1) {
  const file = resolve(process.cwd(), args[envIdx + 1] ?? '')
  if (!existsSync(file)) { console.error(`Env file not found: ${file}`); process.exit(1) }
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (!m || m[1] in process.env) continue
    process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2')
  }
}

const raw =
  process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL || process.env.POSTGRES_URL
if (!raw || /USER:PASSWORD|YOUR_/i.test(raw)) {
  console.error('No usable database URL. Set DATABASE_URL to your Neon connection string first.')
  process.exit(1)
}
const u = new URL(raw)
u.searchParams.delete('sslmode')
u.searchParams.delete('channel_binding')
const local = /localhost|127\.0\.0\.1|\[::1\]/.test(raw)
const client = new pg.Client({
  connectionString: u.toString(),
  ssl: local ? false : { rejectUnauthorized: /\.neon\.tech/.test(raw) },
})

const files = readdirSync(dir).filter((f) => /^\d+.*\.sql$/.test(f)).sort()
await client.connect()
console.log(`Database: ${u.hostname}${u.pathname}  (${files.length} migration files)`)

try {
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`)
  const done = new Set((await client.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name))

  if (!done.size && !args.includes('--baseline')) {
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
    if (args.includes('--baseline')) {
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [f])
      console.log(`  marked  ${f}`)
      continue
    }
    const sql = readFileSync(join(dir, f), 'utf8')
    process.stdout.write(`  running ${f} ... `)
    try {
      await client.query('BEGIN')
      await client.query(sql)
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
