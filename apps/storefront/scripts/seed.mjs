// Loads the demo gallery (the same pieces, drops, categories and pictures as the local site).
//
//   pnpm db:seed -- --env .env.production
//   pnpm db:seed -- --env .env.production --force        replace a catalogue that already has pieces
//   pnpm db:seed -- --env .env.production --customer-email you@example.com [--customer-password '...']
//        also creates a customer login (a random password is printed once if you give none)
//   pnpm db:seed -- --env .env.production --only-customer --customer-email you@example.com
//        creates just the customer login and leaves the catalogue alone
//   The password can also come from the SEED_CUSTOMER_PASSWORD environment variable.
//
// Run `pnpm db:migrate` first. The pictures are Met Open Access (CC0) and Wikimedia Commons
// (public domain / CC0) links; replace them with your own in /admin before launch.
// The owner login for /admin is not a database account: it is ADMIN_PASSWORD in the environment.
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes, scrypt as _scrypt } from 'node:crypto'
import { promisify } from 'node:util'
import { flag, option, connect } from './_db.mjs'

const scrypt = promisify(_scrypt)
const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../../../supabase/seed')
const FILES = ['demo-catalog.sql', 'demo-catalog-details.sql', 'demo-pictures.sql']

async function hashPassword(pw) {
  const salt = randomBytes(16)
  const hash = await scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 })
  return `scrypt$16384$8$1$${salt.toString('base64')}$${hash.toString('base64')}`
}

const client = await connect()
try {
  const t = await client.query(`SELECT to_regclass('public.products') AS p, to_regclass('public.site_settings') AS s`)
  if (!t.rows[0].p || !t.rows[0].s) {
    console.error('The tables are missing. Run the migrations first:  pnpm db:migrate -- --env <file>')
    process.exit(1)
  }
  const onlyCustomer = flag('--only-customer')
  const n = Number((await client.query('SELECT COUNT(*) AS n FROM products')).rows[0].n)
  if (!onlyCustomer && n > 0 && !flag('--force')) {
    console.error(`The catalogue already has ${n} piece(s). Seeding replaces all pieces, drops and categories.\nRun again with --force if that is what you want.`)
    process.exit(1)
  }

  if (!onlyCustomer) {
    for (const f of FILES) {
      process.stdout.write(`  ${f} ... `)
      await client.query(readFileSync(join(dir, f), 'utf8'))
      console.log('ok')
    }
    const c = await client.query(`SELECT (SELECT COUNT(*) FROM drops) AS drops, (SELECT COUNT(*) FROM products) AS pieces,
                                         (SELECT COUNT(*) FROM categories) AS categories, (SELECT COUNT(*) FROM site_settings) AS settings`)
    console.log('Loaded:', JSON.stringify(c.rows[0]))
  }

  const email = option('--customer-email')
  if (email) {
    const given = option('--customer-password') || process.env.SEED_CUSTOMER_PASSWORD
    const password = given || randomBytes(12).toString('base64url')
    if (password.length < 8) {
      console.error('Customer password must be at least 8 characters.')
      process.exit(1)
    }
    const r = await client.query(
      `INSERT INTO customers (email, password_hash, first_name) VALUES ($1, $2, 'Demo')
       ON CONFLICT (lower(email)) DO NOTHING RETURNING id`,
      [email.trim().toLowerCase(), await hashPassword(password)],
    )
    if (r.rowCount) console.log(`Customer created: ${email}${given ? '' : `\n  password (shown once): ${password}`}`)
    else console.log(`Customer ${email} already exists; left unchanged.`)
  }
  console.log('Done.')
} finally {
  await client.end()
}
