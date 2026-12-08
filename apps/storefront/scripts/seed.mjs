// Loads the demo gallery (the same pieces, drops, categories and pictures as the local site).
//
//   pnpm db:seed -- --env .env.production
//   pnpm db:seed -- --env .env.production --force        replace a catalogue that already has pieces
//   pnpm db:seed -- --env .env.production --customer-email you@example.com [--customer-password '...']
//        also creates a customer login (a random password is printed once if you give none)
//   pnpm db:seed -- --env .env.production --only-customer --customer-email you@example.com
//        creates just the customer login and leaves the catalogue alone
//   The password can also come from the SEED_CUSTOMER_PASSWORD environment variable.
//   pnpm db:seed -- --env .env.production --owner-logins --credentials-out .owner-credentials.txt
//        also creates two owner logins for /admin (owner@ and manager@galeria-xolo.test)
//   pnpm db:seed -- --env .env.production --admin "Ana Ruiz <ana@example.com>" [--admin ...]
//        creates owner logins for the people you name (repeat --admin)
//   --only-logins   create the logins only and leave the catalogue alone
//   New owner passwords are easy-to-type words. With --credentials-out they are appended to
//   that (git-ignored) file instead of being printed. Existing logins are never changed.
//
// Run `pnpm db:migrate` first. The pictures are Met Open Access (CC0) and Wikimedia Commons
// (public domain / CC0) links; replace them with your own in /admin before launch.
// ADMIN_PASSWORD in the environment still works as a master login (empty email on /admin/login).
import { readFileSync, appendFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes, scrypt as _scrypt } from 'node:crypto'
import { promisify } from 'node:util'
import { args, flag, option, connect } from './_db.mjs'

const scrypt = promisify(_scrypt)
const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../../../supabase/seed')
const FILES = ['demo-catalog.sql', 'demo-catalog-details.sql', 'demo-pictures.sql']

const WORDS = [
  'amber', 'bronze', 'canvas', 'cedar', 'chalk', 'cobalt', 'copper', 'coral', 'crimson', 'easel', 'ember',
  'fresco', 'garnet', 'gilded', 'granite', 'harbor', 'indigo', 'ivory', 'jade', 'lantern', 'linen', 'marble',
  'meadow', 'mosaic', 'ochre', 'olive', 'onyx', 'opal', 'orchid', 'pearl', 'pigment', 'plaster', 'quartz',
  'raven', 'saffron', 'sable', 'sienna', 'silver', 'slate', 'spruce', 'stone', 'tawny', 'terra', 'timber',
  'topaz', 'umber', 'velvet', 'walnut', 'willow', 'zinc', 'atlas', 'basalt', 'cypress', 'falcon', 'glass',
  'heron', 'iron', 'juniper', 'kiln', 'lotus', 'maple', 'nectar', 'oak', 'pine',
]
const pick = () => WORDS[randomBytes(2).readUInt16BE(0) % WORDS.length]
const friendlyPassword = () => `${pick()}-${pick()}-${pick()}-${pick()}-${10 + (randomBytes(1)[0] % 90)}`

function adminSpecs() {
  const specs = []
  if (flag('--owner-logins')) {
    specs.push({ name: 'Owner', email: 'owner@galeria-xolo.test' })
    specs.push({ name: 'Manager', email: 'manager@galeria-xolo.test' })
  }
  args.forEach((a, i) => {
    if (a !== '--admin') return
    const m = String(args[i + 1] ?? '').match(/^\s*(.+?)\s*<\s*([^<>\s]+@[^<>\s]+)\s*>\s*$/)
    if (!m) {
      console.error(`--admin needs "Name <email>", got: ${args[i + 1] ?? '(nothing)'}`)
      process.exit(1)
    }
    specs.push({ name: m[1], email: m[2] })
  })
  return specs
}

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
  const onlyCustomer = flag('--only-customer') || flag('--only-logins')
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
  const admins = adminSpecs()
  if (admins.length) {
    const has = await client.query(`SELECT to_regclass('public.admin_users') AS t`)
    if (!has.rows[0].t) {
      console.error('The admin_users table is missing. Run the migrations first:  pnpm db:migrate -- --env <file>')
      process.exit(1)
    }
    const out = option('--credentials-out')
    const created = []
    for (const a of admins) {
      const password = friendlyPassword()
      const r = await client.query(
        `INSERT INTO admin_users (email, name, password_hash) VALUES ($1, $2, $3)
         ON CONFLICT (lower(email)) DO NOTHING RETURNING id`,
        [a.email.trim().toLowerCase(), a.name.slice(0, 80), await hashPassword(password)],
      )
      if (r.rowCount) created.push({ ...a, password })
      else console.log(`Owner login ${a.email} already exists; left unchanged.`)
    }
    if (created.length) {
      if (out) {
        const stamp = new Date().toISOString()
        appendFileSync(out, `\n# Owner logins for /admin, created ${stamp}\n` +
          created.map((c) => `${c.name}\n  email:    ${c.email}\n  password: ${c.password}\n`).join(''))
        console.log(`Owner logins created: ${created.map((c) => c.email).join(', ')} (passwords written to ${out})`)
      } else {
        for (const c of created) console.log(`Owner login created: ${c.name} <${c.email}>\n  password (shown once): ${c.password}`)
      }
    }
  }
  console.log('Done.')
} finally {
  await client.end()
}
