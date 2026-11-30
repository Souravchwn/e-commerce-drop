/**
 * Seed script: creates Medusa products from Sanity data and patches medusaProductId back.
 * Run from repo root: node scripts/seed-medusa.mjs
 */
import { createRequire } from 'module'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const require = createRequire(resolve(__dirname, '../apps/storefront/package.json'))
const { createClient } = require('@sanity/client')

function loadEnv() {
  const candidates = [
    resolve(__dirname, '../.env.local'),
    resolve(__dirname, '../.env'),
    resolve(__dirname, '../apps/storefront/.env.local'),
    resolve(__dirname, '../backend/.env'),
  ]
  for (const p of candidates) {
    try {
      const lines = readFileSync(p, 'utf-8').split(/\r?\n/)
      for (const line of lines) {
        const m = line.match(/^([^#\s=][^=]*)=(.*)$/)
        if (m && !process.env[m[1].trim()]) {
          process.env[m[1].trim()] = m[2].trim().replace(/\s+#.*$/, '').replace(/^["']|["']$/g, '')
        }
      }
      console.log(`  Loaded env from: ${p}`)
      break
    } catch {}
  }
}

loadEnv()

const MEDUSA_URL   = process.env.MEDUSA_URL || 'http://localhost:9000'
const ADMIN_EMAIL  = process.env.MEDUSA_ADMIN_EMAIL || 'admin@galeriaxolo.com'
const ADMIN_PASS   = process.env.MEDUSA_ADMIN_PASSWORD || 'Admin1234!'
const SALES_CH_ID  = process.env.MEDUSA_SALES_CHANNEL_ID
const SANITY_TOKEN = process.env.SANITY_API_TOKEN

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'onkksbt6',
  dataset:   process.env.NEXT_PUBLIC_SANITY_DATASET ?? 'production',
  apiVersion: '2024-01-01',
  token: SANITY_TOKEN,
  useCdn: false,
})

// ── helpers ───────────────────────────────────────────────────────────────────
async function medusaLogin() {
  const res = await fetch(`${MEDUSA_URL}/auth/user/emailpass`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASS }),
  })
  const { token } = await res.json().catch(() => ({}))
  if (!token) throw new Error('Medusa login failed')
  return token
}

async function medusaPost(token, path, body) {
  const res = await fetch(`${MEDUSA_URL}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return res.json()
}

async function getSalesChannelId(token) {
  if (SALES_CH_ID) return SALES_CH_ID

  const result = await medusaGet(token, '/admin/sales-channels?limit=1')
  const id = result.sales_channels?.[0]?.id
  if (!id) {
    throw new Error('No Medusa sales channel found. Set MEDUSA_SALES_CHANNEL_ID.')
  }
  return id
}

async function medusaGet(token, path) {
  const res = await fetch(`${MEDUSA_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return res.json()
}

// ── map Sanity status → Medusa status ─────────────────────────────────────────
function toMedusaStatus(sanityStatus) {
  if (sanityStatus === 'live')                         return 'published'
  if (sanityStatus === 'sold' || sanityStatus === 'reserved' || sanityStatus === 'admin_hold') return 'draft'
  return 'draft' // upcoming, default
}

// ── main ──────────────────────────────────────────────────────────────────────
async function main() {
  if (!SANITY_TOKEN) {
    throw new Error('SANITY_API_TOKEN is not set.')
  }

  console.log('🔑  Logging in to Medusa...')
  const token = await medusaLogin()
  const salesChannelId = await getSalesChannelId(token)

  // Fetch published Sanity products (skip draft. prefixed IDs and placeholder "upcoming")
  console.log('📦  Fetching Sanity products...')
  const sanityProducts = await sanity.fetch(
    `*[_type == "product" && !(_id in path("drafts.**")) && slug.current != "upcoming"] | order(price asc) {
      _id, title, slug, price, status, medusaProductId, description
    }`
  )
  console.log(`    Found ${sanityProducts.length} products\n`)

  // Get existing Medusa products to avoid duplication
  const existing = await medusaGet(token, '/admin/products?limit=100')
  const existingTitles = new Set((existing.products || []).map(p => p.title))
  let created = 0
  let failed = 0

  for (const sp of sanityProducts) {
    const priceMajor = sp.price  // Medusa v2 amounts are major units (dollars)

    // Skip if already seeded (title match)
    if (existingTitles.has(sp.title)) {
      console.log(`⏭   Skip (exists): ${sp.title}`)
      continue
    }

    if (sp.medusaProductId) {
      console.log(`⏭   Skip (already linked): ${sp.title} → ${sp.medusaProductId}`)
      continue
    }

    console.log(`➕  Creating: ${sp.title} — $${sp.price} (${sp.status})`)

    // Create product in Medusa
    const result = await medusaPost(token, '/admin/products', {
      title:  sp.title,
      status: toMedusaStatus(sp.status),
      sales_channels: [{ id: salesChannelId }],
      options: [
        {
          title: 'Title',
          values: ['Default'],
        },
      ],
      variants: [
        {
          title: 'Default',
          options: {
            Title: 'Default',
          },
          // 1-of-1 enforcement is via product status (draft on sale/reservation),
          // not stock levels — avoids needing stock locations on the free tier.
          manage_inventory: false,
          prices: [{ currency_code: 'usd', amount: priceMajor }],
        },
      ],
    })

    const medusaProduct = result.product
    if (!medusaProduct?.id) {
      console.error(`    ❌  Failed:`, JSON.stringify(result).slice(0, 200))
      failed++
      continue
    }
    created++

    console.log(`    ✅  Medusa ID: ${medusaProduct.id}`)

    // Patch medusaProductId back into Sanity
    await sanity.patch(sp._id).set({ medusaProductId: medusaProduct.id }).commit()
    console.log(`    ✅  Patched Sanity _id ${sp._id}`)
  }

  if (failed) {
    throw new Error(`Failed to create ${failed} Medusa product(s). Created ${created}.`)
  }

  console.log('\n🎉  Seed complete!')
  console.log('\nMedusa products:')
  const final = await medusaGet(token, '/admin/products?limit=100')
  for (const p of (final.products || [])) {
    console.log(`  ${p.status === 'published' ? '🟢' : '⚫'} ${p.title.padEnd(45)} ${p.id}`)
  }
}

main().catch(e => { console.error('Seed error:', e); process.exit(1) })
