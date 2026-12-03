// Which pictures and short texts the owner can edit. Plain data with no server imports,
// so both the admin form (client) and the storefront (server) can use it.

export type SlotKind = 'image' | 'text' | 'longtext' | 'link'

export interface Slot {
  key:   string
  label: string
  kind:  SlotKind
  hint:  string
  group: 'Home page' | 'Other pages'
}

export const SLOTS = [
  // ── Home page ────────────────────────────────────────────────────────────
  { key: 'home.hero.image', kind: 'image', group: 'Home page', label: 'Top banner picture',
    hint: 'A wide picture behind the top of the home page, at least 2000 px across. Empty: the current drop’s own banner is used.' },

  { key: 'home.feature.image', kind: 'image', group: 'Home page', label: 'Feature band: picture',
    hint: 'An extra full-width band under the drops, for a story, an exhibition or a private sale. Shown only when it has a title.' },
  { key: 'home.feature.title', kind: 'text', group: 'Home page', label: 'Feature band: title',
    hint: 'Leave empty to hide the band.' },
  { key: 'home.feature.text', kind: 'longtext', group: 'Home page', label: 'Feature band: text',
    hint: 'One or two sentences.' },
  { key: 'home.feature.linkLabel', kind: 'text', group: 'Home page', label: 'Feature band: link words',
    hint: 'For example “Read more”.' },
  { key: 'home.feature.linkHref', kind: 'link', group: 'Home page', label: 'Feature band: link address',
    hint: 'A page on this site such as /about, or a full https:// address.' },

  { key: 'home.consign.image', kind: 'image', group: 'Home page', label: 'Consign band: picture',
    hint: 'The “complimentary evaluations” band. Empty: a photo of one of your pieces is used.' },
  { key: 'home.consign.title', kind: 'text', group: 'Home page', label: 'Consign band: title',
    hint: 'Empty: “Complimentary evaluations of property”.' },
  { key: 'home.consign.text', kind: 'text', group: 'Home page', label: 'Consign band: second line',
    hint: 'Empty: “Contact our specialists today.”' },

  { key: 'home.quote.image', kind: 'image', group: 'Home page', label: 'Quote band: picture',
    hint: 'Empty: the featured piece’s photo is used.' },
  { key: 'home.quote.text', kind: 'longtext', group: 'Home page', label: 'Quote band: quote',
    hint: 'Empty: the first line of the featured piece’s description is used.' },
  { key: 'home.quote.by', kind: 'text', group: 'Home page', label: 'Quote band: who said it',
    hint: 'Empty: the piece’s maker and title.' },

  // ── Other pages ──────────────────────────────────────────────────────────
  { key: 'auth.image', kind: 'image', group: 'Other pages', label: 'Log in and sign up picture',
    hint: 'Shown beside the form on large screens. Empty: a photo of one of your pieces.' },
  { key: 'about.image', kind: 'image', group: 'Other pages', label: 'About page picture',
    hint: 'Empty: a photo of one of your pieces.' },
] as const satisfies readonly Slot[]

export type SettingKey = (typeof SLOTS)[number]['key']
export type SiteSettings = Record<SettingKey, string>

/** A link the owner typed: only same-site paths and https addresses are allowed. */
export function safeHref(v: string): string | null {
  const t = v.trim()
  if (/^\/(?!\/)[^\s]*$/.test(t)) return t
  if (/^https:\/\/[^\s]+$/i.test(t)) return t
  return null
}
