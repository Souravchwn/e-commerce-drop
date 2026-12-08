'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { query, isUniqueViolation } from '../../lib/db'
import {
  adminLogin, adminLogout, oneClickLogin, requireAdmin, createAdminAccount, removeAdminAccount, changeAdminPassword,
} from '../../lib/admin'
import { releaseHold } from '../../lib/holds'
import { markOrderShipped, markOrderDelivered, setOrderTracking } from '../../lib/orders'
import { SLOTS, safeHref } from '../../lib/settings'
import { storeImage } from '../../lib/uploads'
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
  revalidateTag('settings')
  for (const p of ['/', '/drops', '/collection', '/about']) revalidatePath(p)
}

// ── Sign in ─────────────────────────────────────────────────────────────────

export async function adminLoginAction(_prev: FormState, form: FormData): Promise<FormState> {
  const email = str(form, 'email')
  const result = await adminLogin(email, String(form.get('password') ?? ''))
  if (result === 'ok') redirect('/admin')
  if (result === 'unconfigured') return { error: 'Enter your email. (The master password ADMIN_PASSWORD is not set.)' }
  if (result === 'throttled')    return { error: 'Too many attempts. Try again in 15 minutes.' }
  return { error: email ? 'Wrong email or password.' : 'Wrong master password.' }
}

export async function oneClickLoginAction(form: FormData) {
  const ok = await oneClickLogin(str(form, 'id'))
  redirect(ok ? '/admin' : '/admin/login')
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
  const images: ImageRef[] = []
  for (const f of real) {
    const r = await storeImage(f, 'pieces', title)
    if (r.error) return { images, error: r.error }
    images.push({ url: r.url as string, alt: title })
  }
  return { images }
}

/**
 * One picture field from an admin form (see ImageField): `<name>Clear` removes it,
 * an uploaded `<name>File` wins, otherwise the `<name>Url` link is kept (https only).
 */
async function imageFromForm(form: FormData, name: string, folder: string, label: string): Promise<{ url: string | null; error?: string }> {
  if (form.get(`${name}Clear`) === 'on') return { url: null }
  const file = form.get(`${name}File`)
  if (file instanceof File && file.size > 0) {
    const r = await storeImage(file, folder, label)
    return r.error ? { url: null, error: r.error } : { url: r.url ?? null }
  }
  const link = str(form, `${name}Url`)
  if (!link) return { url: null }
  if (!/^https:\/\//i.test(link)) return { url: null, error: 'Picture links must start with https://' }
  return { url: link }
}

export async function savePieceAction(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin()
  const id    = uuidOrNull(str(form, 'id'))
  const title = str(form, 'title')
  const price = num(form, 'price')
  if (title.length < 2)                       return { error: 'Give the piece a title.' }
  if (price === null || !Number.isInteger(price) || price < 500) return { error: 'Price must be a whole number of dollars, at least 500.' }
  const country = str(form, 'country').toUpperCase()
  if (country && !/^[A-Z]{2}$/.test(country)) return { error: 'Country of origin is a 2-letter code, like IT or US.' }

  const lotNumber = num(form, 'lotNumber')
  if (lotNumber !== null && (!Number.isInteger(lotNumber) || lotNumber < 1)) return { error: 'Lot number is a whole number, 1 or more.' }
  const estLow  = num(form, 'estimateLow')
  const estHigh = num(form, 'estimateHigh')
  if ((estLow === null) !== (estHigh === null)) return { error: 'Fill in both ends of the estimate, or leave both empty.' }
  if (estLow !== null && estHigh !== null) {
    if (!Number.isInteger(estLow) || !Number.isInteger(estHigh) || estLow < 1) return { error: 'The estimate is whole dollars.' }
    if (estLow > estHigh) return { error: 'The low estimate can’t be above the high one.' }
  }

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

  // Catalogue detail. Parameters $16 onward, in both the UPDATE and the INSERT below.
  const extra = [
    lotNumber, str(form, 'maker') || null, str(form, 'makerDates') || null, str(form, 'period') || null,
    str(form, 'medium') || null, str(form, 'provenance') || null, str(form, 'conditionReport') || null,
    estLow, estHigh,
  ]

  let pieceId = id
  try {
    if (id) {
      await query(
        `UPDATE products SET title=$2, description=$3, images=$4::jsonb, price=$5, drop_id=$6, category_id=$7,
           published=$8, weight_grams=$9, length_cm=$10, width_cm=$11, height_cm=$12, hs_code=$13,
           country_of_origin=$14, sort_order=$15, lot_number=$16, maker=$17, maker_dates=$18, period=$19,
           medium=$20, provenance=$21, condition_report=$22, estimate_low=$23, estimate_high=$24,
           updated_at=now() WHERE id=$1`,
        [id, ...vals, ...extra],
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
           weight_grams, length_cm, width_cm, height_cm, hs_code, country_of_origin, sort_order, slug,
           lot_number, maker, maker_dates, period, medium, provenance, condition_report, estimate_low, estimate_high)
         VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,
                 CASE WHEN EXISTS (SELECT 1 FROM products WHERE slug = $15) THEN $15 || '-' || substr(md5(random()::text), 1, 5) ELSE $15 END,
                 $16,$17,$18,$19,$20,$21,$22,$23,$24)
         RETURNING id`,
        [...vals, base, ...extra],
      )
      pieceId = row.id
    }
  } catch (err) {
    if (isUniqueViolation(err)) return { error: 'That name or lot number is already used in this drop.' }
    console.error('[admin] save piece failed:', err)
    return { error: 'Couldn’t save. Check the fields and try again.' }
  }

  refreshSite()
  redirect(`/admin/pieces/${pieceId}?saved=1`)
}

export async function deletePieceAction(form: FormData) {
  await requireAdmin()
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
  await requireAdmin()
  const id    = uuidOrNull(str(form, 'id'))
  const title = str(form, 'title')
  const opensRaw = str(form, 'opensAt') // datetime-local, entered in UTC
  const opens = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(opensRaw) ? opensRaw : `${opensRaw}Z`)
  const summary = str(form, 'summary')
  if (!title)                  return { error: 'Give the drop a name.' }
  if (isNaN(opens.getTime()))  return { error: 'Pick when the drop opens.' }
  if (summary.length > 320)    return { error: 'Keep the summary under 320 characters.' }

  const coverRes = await imageFromForm(form, 'cover', 'drops', `${title} cover`)
  if (coverRes.error) return { error: coverRes.error }
  const cover = coverRes.url

  const heroRes = await imageFromForm(form, 'hero', 'drops', `${title} banner`)
  if (heroRes.error) return { error: heroRes.error }
  const hero = heroRes.url

  try {
    if (id) {
      await query(
        'UPDATE drops SET title=$2, opens_at=$3, summary=$4, cover_url=$5, hero_url=$6, updated_at=now() WHERE id=$1',
        [id, title, opens, summary || null, cover, hero],
      )
    } else {
      const [{ next }] = await query<{ next: number }>('SELECT COALESCE(MAX(number), 0) + 1 AS next FROM drops')
      await query(
        `INSERT INTO drops (number, title, slug, opens_at, summary, cover_url, hero_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [next, title, `${slugify(title)}-${next}`, opens, summary || null, cover, hero],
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
  await requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (id) await query('DELETE FROM drops WHERE id = $1', [id]) // pieces stay, just unassigned
  refreshSite()
  redirect('/admin/drops')
}

// ── Categories (a category with a picture appears as a tile on the home page) ──

export async function saveCategoryAction(form: FormData) {
  await requireAdmin()
  const title = str(form, 'title')
  if (!title) return
  await query(
    `INSERT INTO categories (title, slug) VALUES ($1, $2)
     ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title`,
    [title.slice(0, 60), slugify(title)],
  )
  revalidatePath('/admin/categories')
}

export async function saveCategoryImageAction(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (!id) return { error: 'That category isn’t there any more.' }
  const img = await imageFromForm(form, 'image', 'categories', str(form, 'title') || 'category')
  if (img.error) return { error: img.error }
  await query('UPDATE categories SET image_url = $2 WHERE id = $1', [id, img.url])
  refreshSite()
  revalidatePath('/admin/categories')
  return { ok: img.url ? 'Saved.' : 'Picture removed.' }
}

export async function deleteCategoryAction(form: FormData) {
  await requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (id) await query('DELETE FROM categories WHERE id = $1', [id])
  revalidatePath('/admin/categories')
}

// ── Orders and wire holds ───────────────────────────────────────────────────

export async function shipOrderAction(form: FormData) {
  await requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (!id) return
  await markOrderShipped(id, str(form, 'tracking').slice(0, 200) || null)
  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${id}`)
  revalidatePath('/admin')
}

export async function deliveredOrderAction(form: FormData) {
  await requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (!id) return
  await markOrderDelivered(id)
  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${id}`)
}

export async function trackingOrderAction(form: FormData) {
  await requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (!id) return
  await setOrderTracking(id, str(form, 'tracking').slice(0, 200) || null)
  revalidatePath(`/admin/orders/${id}`)
}

export async function releaseHoldAction(form: FormData) {
  await requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (!id) return
  const res = await releaseHold(id)
  redirect(`/admin/holds?${res.ok ? 'released=1' : `error=${encodeURIComponent(res.error)}`}`)
}

// ── Site settings (pictures and short texts) ────────────────────────────────

export async function saveSettingsAction(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin()
  const values: Record<string, string> = {}

  for (const slot of SLOTS) {
    if (slot.kind === 'image') {
      const r = await imageFromForm(form, slot.key, 'site', slot.label)
      if (r.error) return { error: `${slot.label}: ${r.error}` }
      values[slot.key] = r.url ?? ''
    } else if (slot.kind === 'link') {
      const v = str(form, slot.key)
      if (v && !safeHref(v)) return { error: `${slot.label}: use a page like /about or a full https:// address.` }
      values[slot.key] = v
    } else {
      const v = str(form, slot.key)
      const max = slot.kind === 'longtext' ? 400 : 120
      if (v.length > max) return { error: `${slot.label}: keep it under ${max} characters.` }
      values[slot.key] = v
    }
  }

  try {
    for (const [key, value] of Object.entries(values)) {
      if (value === '') {
        await query('DELETE FROM site_settings WHERE key = $1', [key])
      } else {
        await query(
          `INSERT INTO site_settings (key, value) VALUES ($1, $2)
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
          [key, value],
        )
      }
    }
  } catch (err) {
    console.error('[admin] save settings failed:', err)
    return { error: 'Couldn’t save the settings. Try again.' }
  }

  refreshSite()
  revalidatePath('/account/login')
  revalidatePath('/account/signup')
  return { ok: 'Saved. The website is updated.' }
}

// ── Owner logins ────────────────────────────────────────────────────────────

export async function addAdminAction(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin()
  const err = await createAdminAccount({ email: str(form, 'email'), name: str(form, 'name'), password: String(form.get('password') ?? '') })
  if (err) return { error: err }
  revalidatePath('/admin/team')
  return { ok: 'Login added. Send them the email and password privately.' }
}

export async function removeAdminAction(form: FormData) {
  const me = await requireAdmin()
  const id = uuidOrNull(str(form, 'id'))
  if (!id) return
  const err = await removeAdminAccount(id, me)
  redirect(`/admin/team${err ? `?error=${encodeURIComponent(err)}` : '?removed=1'}`)
}

export async function changePasswordAction(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin()
  const next = String(form.get('next') ?? '')
  if (next !== String(form.get('confirm') ?? '')) return { error: 'The two new passwords don’t match.' }
  const err = await changeAdminPassword(me, String(form.get('current') ?? ''), next)
  return err ? { error: err } : { ok: 'Password changed. Other devices are signed out.' }
}
