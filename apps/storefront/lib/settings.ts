import { unstable_cache } from 'next/cache'
import { query } from './db'
import { SLOTS, type SiteSettings } from './settings-slots'

// Owner-editable pictures and short texts (the `site_settings` table).
// Every key is optional: an empty value means "use the built-in fallback", so the
// site always renders. The admin screen at /admin/settings is built from SLOTS.

export { SLOTS, safeHref } from './settings-slots'
export type { Slot, SlotKind, SettingKey, SiteSettings } from './settings-slots'

/** Straight from Postgres. Used by the admin screen so it never shows stale values. */
export async function readSettings(): Promise<SiteSettings> {
  const rows = await query<{ key: string; value: string }>('SELECT key, value FROM site_settings')
  const map = new Map(rows.map((r) => [r.key, r.value]))
  const out = {} as SiteSettings
  for (const s of SLOTS) out[s.key] = map.get(s.key) ?? ''
  return out
}

/** Cached for the storefront; the 'settings' tag is revalidated whenever the owner saves. */
export const getSiteSettings = unstable_cache(readSettings, ['site-settings'], {
  tags: ['settings'],
  revalidate: 60,
})

/**
 * Settings with a safe empty fallback, for pages that must render even if the table is missing.
 * With `strict`, only a missing table falls back; a database outage throws, so an ISR
 * page keeps serving its last good version instead of caching one without settings.
 */
export async function siteSettings(opts: { strict?: boolean } = {}): Promise<SiteSettings> {
  try {
    return await getSiteSettings()
  } catch (err) {
    if (opts.strict && (err as { code?: string })?.code !== '42P01') throw err
    const out = {} as SiteSettings
    for (const s of SLOTS) out[s.key] = ''
    return out
  }
}
