// Shared by migrate.mjs and seed.mjs: reads --env <file>, picks the database URL, returns a connected client.
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import pg from 'pg'

export const args = process.argv.slice(2)
export const flag = (name) => args.includes(name)
export const option = (name) => {
  const i = args.indexOf(name)
  return i === -1 ? undefined : args[i + 1]
}

export async function connect() {
  const envFile = option('--env')
  if (envFile) {
    const file = resolve(process.cwd(), envFile)
    if (!existsSync(file)) {
      console.error(`Env file not found: ${file}`)
      process.exit(1)
    }
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
      if (!m || m[1] in process.env) continue
      process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2')
    }
  }
  const raw =
    process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL || process.env.POSTGRES_URL
  if (!raw || /USER:PASSWORD|YOUR-HOST/i.test(raw)) {
    console.error('No usable database URL. Put your Neon connection string in DATABASE_URL (or DATABASE_URL_UNPOOLED) first.')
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
  await client.connect()
  console.log(`Database: ${u.hostname}${u.pathname}`)
  return client
}
