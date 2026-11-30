/**
 * Galeriaxolo — fill the demo catalog with REAL sculptures from
 * The Metropolitan Museum of Art's Open Access collection (CC0 images + data).
 *
 *   node scripts/seed-sanity-met.mjs
 *
 * Re-uses the existing demo product documents (same _id, status, Medusa link)
 * and replaces title / slug / images / description / origin. Idempotent.
 * Afterwards run the catalog sync so Medusa picks up new titles and prices:
 *   curl -X POST localhost:3000/api/admin/sync-products -H "Authorization: Bearer $ADMIN_API_SECRET"
 *
 * These are museum objects shown as DEMO listings — every description says so.
 * Replace them with your own inventory before launch.
 */

import { createRequire } from 'module'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const require = createRequire(resolve(__dirname, '../apps/storefront/package.json'))
const { createClient } = require('@sanity/client')

for (const line of readFileSync(resolve(__dirname, '../apps/storefront/.env.local'), 'utf-8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim()
}

const sanity = createClient({
  projectId:  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset:    process.env.NEXT_PUBLIC_SANITY_DATASET ?? 'production',
  apiVersion: '2024-01-01',
  token:      process.env.SANITY_API_TOKEN,
  useCdn:     false,
})

const MET = 'https://collectionapi.metmuseum.org/public/collection/v1/objects'
const UA  = { 'User-Agent': 'galeriaxolo-seed/1.0 (demo catalog)' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// existing Sanity doc  →  Met object, price, status, ISO origin
const PIECES = [
  { doc: 'product.carved-marble-head-study',        met: 250678, price: 4200,  status: 'live',     origin: 'IT' },
  { doc: 'product.han-dynasty-jade-bi-disc',        met: 330000, price: 8500,  status: 'live',     origin: 'GR' },
  { doc: 'product.kuba-kingdom-ceremonial-mask',    met: 72381,  price: 12000, status: 'live',     origin: 'PK' },
  { doc: 'product.bronze-torso-fragment',           met: 256661, price: 2800,  status: 'live',     origin: 'IT' },
  { doc: 'product.etruscan-terracotta-antefix',     met: 248901, price: 18500, status: 'upcoming', origin: 'GR' },
  { doc: 'product.meiji-cloisonne-vessel',          met: 247569, price: 1650,  status: 'upcoming', origin: 'GR' },
  { doc: '8e4ab5f8-b780-4c67-8d7d-9bc20892c372',    met: 59356,  price: 600,   status: 'upcoming', origin: 'JP' },
  { doc: 'product.art-nouveau-bronze-figurine',     met: 250787, price: 3400,  status: 'sold',     origin: 'IT' },
  { doc: 'product.roman-cobalt-glass-unguentarium', met: 241195, price: 980,   status: 'sold',     origin: 'CY' },
]

const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 90)
let k = 0
const key = () => `k${Date.now().toString(36)}${(k++).toString(36)}`
const block = (text, marks = []) => ({
  _type: 'block', _key: key(), style: 'normal', markDefs: [],
  children: [{ _type: 'span', _key: key(), text, marks }],
})

async function getJson(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: UA })
    const text = await res.text()
    try { return JSON.parse(text) } catch { await sleep(8000 * (attempt + 1)) } // bot wall → back off
  }
  throw new Error(`Met API kept refusing ${url}`)
}

async function uploadImage(url, filename) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: UA })
    const type = res.headers.get('content-type') ?? ''
    if (res.ok && type.startsWith('image/')) {
      const buf = Buffer.from(await res.arrayBuffer())
      return sanity.assets.upload('image', buf, { filename, contentType: type })
    }
    await sleep(8000 * (attempt + 1))
  }
  throw new Error(`image download failed: ${url}`)
}

const dropDate = (status, i) => {
  const DAY = 86400000
  return new Date(status === 'upcoming' ? Date.now() + (3 + i * 4) * DAY : Date.now() - (10 + i) * DAY).toISOString()
}

for (const [i, p] of PIECES.entries()) {
  const o = await getJson(`${MET}/${p.met}`)
  if (!o.isPublicDomain) { console.log(`skip ${p.met}: not public domain`); continue }

  const urls = [o.primaryImage, ...(o.additionalImages ?? []).slice(0, 2)].filter(Boolean)
  const images = []
  for (const [n, url] of urls.entries()) {
    await sleep(1500)
    const asset = await uploadImage(url, `met-${o.objectID}-${n}.jpg`)
    images.push({
      _type: 'image', _key: key(),
      asset: { _type: 'reference', _ref: asset._id },
      alt: `${o.title}, ${o.medium.toLowerCase()}, ${o.objectDate}${n ? ` — view ${n + 1}` : ''}`,
    })
  }

  const maker = o.artistDisplayName || o.culture || o.period || ''
  const description = [
    block(`${o.title}. ${[maker, o.objectDate].filter(Boolean).join(', ')}.`),
    block(`Medium: ${o.medium}.`),
    ...(o.dimensions ? [block(`Dimensions: ${o.dimensions.replace(/\r?\n/g, '; ')}.`)] : []),
    block(`Demo listing — this object is in the collection of The Metropolitan Museum of Art (${o.creditLine}; accession ${o.accessionNumber}). Image and data: The Met Open Access, CC0. Not for sale; replace with your own inventory before launch.`, ['em']),
  ]

  const fields = {
    title:           o.title,
    slug:            { _type: 'slug', current: slugify(o.title) },
    images,
    description,
    price:           p.price,
    status:          p.status,
    dropDate:        dropDate(p.status, i),
    hsCode:          '9706.00',          // antiques > 100 years
    countryOfOrigin: p.origin,
  }

  const tx = sanity.transaction().patch(p.doc, (patch) =>
    patch.set(fields).setIfMissing({ weightGrams: 4000, dimensions: { lengthCm: 50, widthCm: 40, heightCm: 40 } }))
  // Keep any open draft in step so the Studio doesn't show stale unpublished edits
  const draftId = `drafts.${p.doc}`
  if (await sanity.getDocument(draftId)) tx.delete(draftId)
  await tx.commit()

  console.log(`✓ ${p.doc} → ${o.title} (${images.length} image${images.length === 1 ? '' : 's'}, $${p.price}, ${p.status})`)
  await sleep(2000)
}
console.log('\nDone. Now run the catalog sync so Medusa gets the new titles/prices.')
