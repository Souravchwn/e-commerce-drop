'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath, revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { put } from '@vercel/blob'
import { query, isUniqueViolation } from '../../lib/db'
import { adminLogin, adminLogout, requireAdmin } from '../../lib/admin'
import { releaseHold } from '../../lib/holds'
import { markOrderShipped } from '../../lib/orders'
import type { ImageRef } from '../../types'

export type FormState = { error?: string; ok?: string } | null

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const num = (f: FormData, k: string) => { const v = str(f, k); return v === '' ? null : Number(v) }
const uuidOrNull = (v: string) => (/^[0-9a-f-]{36}$/i.test(v) ? v : null)

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item'

/** Everything that shows on the public site changes when the catalogue does. */
function refreshSite() {
  revalidateTag('products')
  for (const p of ['/', '/drop', '/shop', '/collection']) revalidatePath(p)
}

// ── Sign in ─────────────────────────────────────────────────────────────────

export async function adminLoginAction(_prev: FormState, form: FormData): Promise<FormState> {
  const result = await adminLogin(String(form.get('password') ?? ''))
  if (result === 'ok') redirect('/admin')
  if (result === 'unconfigured') return { error: 'ADMIN_PASSWORD is not set (it needs at least 12 characters).' }
  if (result === 'throttled')    return { error: 'Too many attempts. Try again in 15 minutes.' }
  return { error: 'Wrong password.' }
}

export async function adminLogoutAction() {
  adminLogout()
  redirect('/admin/login')
}

// ── Pieces ──────────────────────────────────────────────────────────────────

function parseImages(text: string): ImageRef[] {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
    const [url, ...alt] = line.split('|')
    return { url: url.trim(), alt: alt.join('|').trim() || '' }
  }).filter((i) => /^https:\/\//i.test(i.url))
}

async function uploadPhotos(files: File[], title: string): Promise<{ images: ImageRef[]; error?: string }> {
  const real = files.filter((f) => f.size > 0)
  if (real.length === 0) return { images: [] }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return { images: [], error: 'Photo upload isn’t set up yet (BLOB_READ_WRITE_TOKEN). Paste image links instead.' }
  }
  const images: ImageRef[] = []
  for (const f of real) {
    if (!/^image\/(jpeg|png|webp|avif)$/.test(f.type)) return { images, error: `${f.name}: only JPG, PNG, WebP or AVIF photos.` }
    if (f.size > 8 * 1024 * 1024) return { images, error: `${f.name} is over 8 MB. Resize it and try again.` }
    const ext  = f.type.split('/')[1].replace('jpeg', 'jpg')
    const blob = await put(`pieces/${slugify(title)}-${randomUUID().slice(0, 8)}.${ext}`, f, { access: 'public', contentType: f.type })
    images.push({ url: blob.url, alt: title })
  }
  return { images }
}

export async function savePieceAction(_prev: FormState, form: FormData): Promise<FormState> {
  requireAdmin()
  const id    = uuidOrNull(str(form, 'id'))
  const title = str(form, 'title')
  const price = num(form, 'price')
  if (title.length < 2)                       return { error: 'Give the piece a title.' }
  if (price === null || !Number.isInteger(price) || price < 500) return { error: 'Price must be a whole number of dollars, at least 500.' }
  const country = str(form, 'country').toUpperCase()
  if (country && !/^[A-Z]{2}$/.test(country)) return { error: 'Country of origin is a 2-letter code, like IT or US.' }

  const up = await uploadPhotos(form.getAll('photos') as File[], title)
  if (up.error) return { error: up.error }
  const images = [...parseImages(str(form, 'images')), ...up.images]
  const published = form.get('published') === 'on'
  if (published && images.length === 0) return { error: 'Add at least one photo before publishing.' }

  const status = str(form, 'status')
  const vals = [
    title, str(form, 'description'), JSON.stringify(images), price,
    uuidOrNull(str(form, 'dropId')), uuidOrNull(str(form, 'categoryId')), published,
    num(form, 'weight'), num(form, 'length'), num(form, 'width'), num(form, 'height'),
    str(form, 'hsCode') || null, country || null, num(form, 'sortOrder') ?? 0,
  ]

  let pieceId = id
  try {
    if (id) {
      await query(
        `UPDATE products SET title=$2, description=$3, images=$4::jsonb, price=$5, drop_id=$6, category_id=$7,
           published=$8, weight_grams=$9, length_cm=$10, width_cm=$11, height_cm=$12, hs_code=$13,
           country_of_origin=$14, sort_order=$15, updated_at=now() WHERE id=$1`,
        [id, ...vals],
      )
      // Only available <-> sold may be changed by hand; reserved/admin_hold belong to checkout.
      if (status === 'available' || status === 'sold') {
        await query(
          `UPDATE products SET status=$2 WHERE id=$1 AND status IN ('available','sold')
             AND NOT EXISTS (SELECT 1 FROM product_reservations r
                              WHERE r.product_id = products.id::text AND r.status IN ('reserved','admin_hold','completed'))`,
          [id, status],
        )
      }
    } else {
      const base = slugify(title)
      const [row] = await query<{ id: string }>(
        `INSERT INTO products (title, description, images, price, drop_id, category_id, published,
           weight_grams, length_cm, width_cm, height_cm, hs_code, country_of_origin, sort_order, slug)
         VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,
                 CASE WHEN EXISTS (SELECT 1 FROM products WHERE slug = $15) THEN $15 || '-' || substr(md5(random()::text), 1, 5) ELSE $15 END)
         RETURNING id`,
        [...vals, base],
      )
      pieceId = row.id
    }
  } catch (err) {
    if (isUniqueViolation(err)) return { error: 'Something with that name already exists.' }
    console.error('[admin] save piece failed:', err)
    return { error: 'Couldn’t save. Check the fields and try again.' }
  }

  refreshSite()
  redirect(`/admin/pieces/${pieceId}?saved=1`)
}

export async function deletePieceAction(form: FormData) {
  requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (!id) return
  // Never delete a piece that has (or had) money attached; unpublish instead.
  const [used] = await query<{ n: string }>(
    `SELECT (SELECT COUNT(*) FROM product_reservations WHERE product_id = $1)
          + (SELECT COUNT(*) FROM orders WHERE product_id = $1) AS n`, [id],
  )
  if (Number(used?.n ?? 0) > 0) {
    await query('UPDATE products SET published = false WHERE id = $1', [id])
  } else {
    await query('DELETE FROM products WHERE id = $1', [id])
  }
  refreshSite()
  redirect('/admin/pieces')
}

// ── Drops ───────────────────────────────────────────────────────────────────

export async function saveDropAction(_prev: FormState, form: FormData): Promise<FormState> {
  requireAdmin()
  const id    = uuidOrNull(str(form, 'id'))
  const title = str(form, 'title')
  const opensRaw = str(form, 'opensAt') // datetime-local, entered in UTC
  const opens = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(opensRaw) ? opensRaw : `${opensRaw}Z`)
  const summary = str(form, 'summary')
  if (!title)                  return { error: 'Give the drop a name.' }
  if (isNaN(opens.getTime()))  return { error: 'Pick when the drop opens.' }
  if (summary.length > 320)    return { error: 'Keep the summary under 320 characters.' }

  const cover = str(form, 'coverUrl') || null
  if (cover && !/^https:\/\//i.test(cover)) return { error: 'The cover image must be a https:// link, or leave it empty.' }

  try {
    if (id) {
      await query(
        'UPDATE drops SET title=$2, opens_at=$3, summary=$4, cover_url=$5, updated_at=now() WHERE id=$1',
        [id, title, opens, summary || null, cover],
      )
    } else {
      const [{ next }] = await query<{ next: number }>('SELECT COALESCE(MAX(number), 0) + 1 AS next FROM drops')
      await query(
        `INSERT INTO drops (number, title, slug, opens_at, summary, cover_url)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [next, title, `${slugify(title)}-${next}`, opens, summary || null, cover],
      )
    }
  } catch (err) {
    if (isUniqueViolation(err)) return { error: 'A drop with that name already exists.' }
    console.error('[admin] save drop failed:', err)
    return { error: 'Couldn’t save the drop.' }
  }
  refreshSite()
  redirect('/admin/drops')
}

export async function deleteDropAction(form: FormData) {
  requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (id) await query('DELETE FROM drops WHERE id = $1', [id]) // pieces stay, just unassigned
  refreshSite()
  redirect('/admin/drops')
}

// ── Categories (back-office only; the storefront doesn't show them) ─────────

export async function saveCategoryAction(form: FormData) {
  requireAdmin()
  const title = str(form, 'title')
  if (!title) return
  await query(
    `INSERT INTO categories (title, slug) VALUES ($1, $2)
     ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title`,
    [title.slice(0, 60), slugify(title)],
  )
  revalidatePath('/admin/categories')
}

export async function deleteCategoryAction(form: FormData) {
  requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (id) await query('DELETE FROM categories WHERE id = $1', [id])
  revalidatePath('/admin/categories')
}

// ── Orders and wire holds ───────────────────────────────────────────────────

export async function shipOrderAction(form: FormData) {
  requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (!id) return
  await markOrderShipped(id, str(form, 'tracking').slice(0, 200) || null)
  revalidatePath('/admin/orders')
}

export async function releaseHoldAction(form: FormData) {
  requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (!id) return
  const res = await releaseHold(id)
  redirect(`/admin/holds?${res.ok ? 'released=1' : `error=${encodeURIComponent(res.error)}`}`)
}
