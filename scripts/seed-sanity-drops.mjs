/**
 * Galeria Xolo — create demo Drops and back-office Categories, and link the
 * demo pieces to them. Run after seed-sanity-met.mjs:
 *
 *   node scripts/seed-sanity-drops.mjs
 *
 * Idempotent: fixed document ids, createOrReplace for drops/categories and
 * patches on products. Drop 02's pieces get their dropDate aligned with the
 * drop's opening time, because checkout uses each piece's own dropDate.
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

const CATEGORIES = [
  { _id: 'category.classical-antiquities', title: 'Classical antiquities', slug: 'classical-antiquities' },
  { _id: 'category.asian-art',             title: 'Asian art',             slug: 'asian-art' },
  { _id: 'category.bronzes',               title: 'Bronzes',               slug: 'bronzes' },
]

const DROPS = [
  {
    _id: 'drop.01', number: 1, title: 'Marble & Bronze', slug: 'drop-01-marble-bronze',
    opensAt: '2026-11-12T20:00:00.000Z',
    summary: 'Six works in marble and bronze — a Herakles head, a torso of Aphrodite, a seated Buddha and three small bronzes.',
  },
  {
    _id: 'drop.02', number: 2, title: 'Clay & Stone', slug: 'drop-02-clay-stone',
    opensAt: '2026-12-19T20:00:00.000Z',
    summary: 'Three intimate pieces: a marble head of a youth, a terracotta woman and a carved netsuke.',
  },
]

// product id → [drop id, category id]
const LINKS = {
  'product.roman-cobalt-glass-unguentarium': ['drop.01', 'category.classical-antiquities'],
  'product.art-nouveau-bronze-figurine':     ['drop.01', 'category.bronzes'],
  'product.bronze-torso-fragment':           ['drop.01', 'category.bronzes'],
  'product.kuba-kingdom-ceremonial-mask':    ['drop.01', 'category.asian-art'],
  'product.han-dynasty-jade-bi-disc':        ['drop.01', 'category.classical-antiquities'],
  'product.carved-marble-head-study':        ['drop.01', 'category.classical-antiquities'],
  'product.etruscan-terracotta-antefix':     ['drop.02', 'category.classical-antiquities'],
  'product.meiji-cloisonne-vessel':          ['drop.02', 'category.classical-antiquities'],
  '8e4ab5f8-b780-4c67-8d7d-9bc20892c372':    ['drop.02', 'category.asian-art'],
}

const tx = sanity.transaction()
for (const c of CATEGORIES) {
  tx.createOrReplace({ _id: c._id, _type: 'category', title: c.title, slug: { _type: 'slug', current: c.slug } })
}
for (const d of DROPS) {
  tx.createOrReplace({
    _id: d._id, _type: 'drop', number: d.number, title: d.title,
    slug: { _type: 'slug', current: d.slug }, opensAt: d.opensAt, summary: d.summary,
  })
}
const opensAt = Object.fromEntries(DROPS.map((d) => [d._id, d.opensAt]))
for (const [productId, [dropId, categoryId]] of Object.entries(LINKS)) {
  const set = {
    drop:     { _type: 'reference', _ref: dropId },
    category: { _type: 'reference', _ref: categoryId },
  }
  // Upcoming drop: every piece opens with the drop.
  if (new Date(opensAt[dropId]).getTime() > Date.now()) set.dropDate = opensAt[dropId]
  tx.patch(productId, (p) => p.set(set))
}

const res = await tx.commit()
console.log(`✓ ${CATEGORIES.length} categories, ${DROPS.length} drops, ${Object.keys(LINKS).length} pieces linked (${res.results.length} mutations)`)
