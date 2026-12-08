'use client'

import { useFormState, useFormStatus } from 'react-dom'
import {
  adminLoginAction, addAdminAction, changePasswordAction, savePieceAction, saveDropAction, saveSettingsAction, saveCategoryImageAction, type FormState,
} from './actions'
import ImageField from './ImageField'
import PhotosField from './PhotosField'
import { SLOTS } from '../../lib/settings-slots'

const input = 'w-full bg-transparent border border-s-border px-3 py-2.5 text-sm text-s-fg focus:outline-none focus:border-s-fg'
const label = 'block text-2xs font-semibold uppercase tracking-[0.2em] text-s-muted mb-1.5'
const hint  = 'text-xs text-s-muted mt-1'

function Save({ children = 'Save', busy = 'Saving…' }: { children?: React.ReactNode; busy?: string }) {
  const { pending } = useFormStatus()
  return (
    <button
      disabled={pending}
      className="bg-s-fg text-s-bg px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] hover:opacity-80 transition-opacity disabled:opacity-50"
    >
      {pending ? busy : children}
    </button>
  )
}

function Msg({ state }: { state: FormState }) {
  if (!state) return null
  return state.error
    ? <p role="alert" className="text-sm text-s-red">{state.error}</p>
    : <p className="text-sm text-s-fg">{state.ok}</p>
}

export function LoginForm() {
  const [state, action] = useFormState(adminLoginAction, null)
  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="email" className={label}>Email</label>
        <input id="email" name="email" type="email" autoComplete="username" className={input} placeholder="you@example.com" />
      </div>
      <div>
        <label htmlFor="password" className={label}>Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
      </div>
      <Msg state={state} />
      <Save busy="Checking…">Sign in</Save>
      <p className={hint}>Master password only: leave the email empty.</p>
    </form>
  )
}

export function AddAdminForm() {
  const [state, action] = useFormState(addAdminAction, null)
  return (
    <form action={action} className="grid sm:grid-cols-2 gap-4">
      <div>
        <label htmlFor="a-name" className={label}>Name</label>
        <input id="a-name" name="name" required maxLength={80} className={input} />
      </div>
      <div>
        <label htmlFor="a-email" className={label}>Email</label>
        <input id="a-email" name="email" type="email" required className={input} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="a-pw" className={label}>Password</label>
        <input id="a-pw" name="password" type="text" required minLength={12} autoComplete="new-password" className={input} />
        <p className={hint}>At least 12 characters. Three or four ordinary words work well.</p>
      </div>
      <div className="sm:col-span-2 flex items-center gap-4"><Save>Add login</Save><Msg state={state} /></div>
    </form>
  )
}

export function ChangePasswordForm() {
  const [state, action] = useFormState(changePasswordAction, null)
  return (
    <form action={action} className="space-y-4 max-w-sm">
      <div>
        <label htmlFor="pw-cur" className={label}>Current password</label>
        <input id="pw-cur" name="current" type="password" required autoComplete="current-password" className={input} />
      </div>
      <div>
        <label htmlFor="pw-new" className={label}>New password</label>
        <input id="pw-new" name="next" type="password" required minLength={12} autoComplete="new-password" className={input} />
      </div>
      <div>
        <label htmlFor="pw-again" className={label}>New password again</label>
        <input id="pw-again" name="confirm" type="password" required minLength={12} autoComplete="new-password" className={input} />
      </div>
      <Msg state={state} />
      <Save>Change password</Save>
    </form>
  )
}

type Option = { id: string; title: string }

export interface PieceFormValues {
  id?: string; title?: string; price?: number; description?: string; images?: string
  dropId?: string | null; categoryId?: string | null; published?: boolean; status?: string
  weight?: number | null; length?: string | null; width?: string | null; height?: string | null
  hsCode?: string | null; country?: string | null; sortOrder?: number
  lotNumber?: number | null; maker?: string | null; makerDates?: string | null; period?: string | null
  medium?: string | null; provenance?: string | null; conditionReport?: string | null
  estimateLow?: number | null; estimateHigh?: number | null
}

export function PieceForm({ v, drops, categories, locked }: {
  v: PieceFormValues; drops: Option[]; categories: Option[]; locked?: string
}) {
  const [state, action] = useFormState(savePieceAction, null)
  return (
    <form action={action} className="space-y-8 max-w-2xl">
      {v.id && <input type="hidden" name="id" value={v.id} />}

      <div className="grid sm:grid-cols-[1fr,160px] gap-4">
        <div>
          <label htmlFor="title" className={label}>Title</label>
          <input id="title" name="title" defaultValue={v.title} required className={input} />
        </div>
        <div>
          <label htmlFor="price" className={label}>Price (USD)</label>
          <input id="price" name="price" type="number" min={500} step={1} defaultValue={v.price} required className={input} />
          <p className={hint}>$5,000 and over is bank wire only.</p>
        </div>
      </div>

      <div>
        <label htmlFor="description" className={label}>Description</label>
        <textarea id="description" name="description" rows={7} defaultValue={v.description} className={input} />
        <p className={hint}>Leave a blank line between paragraphs. The first one is the short blurb on the cards.</p>
      </div>

      <fieldset className="border-t border-s-border pt-6">
        <legend className={`${label} pr-3`}>Catalogue entry</legend>
        <div className="grid sm:grid-cols-[100px,1fr,1fr] gap-4">
          <div><label htmlFor="lotNumber" className={label}>Lot no.</label><input id="lotNumber" name="lotNumber" type="number" min={1} step={1} defaultValue={v.lotNumber ?? ''} className={input} /></div>
          <div><label htmlFor="maker" className={label}>Artist or maker</label><input id="maker" name="maker" defaultValue={v.maker ?? ''} className={input} /></div>
          <div><label htmlFor="makerDates" className={label}>Their dates</label><input id="makerDates" name="makerDates" placeholder="1928 to 1987" defaultValue={v.makerDates ?? ''} className={input} /></div>
          <div className="sm:col-span-2"><label htmlFor="period" className={label}>Period or year</label><input id="period" name="period" placeholder="Roman, 2nd century" defaultValue={v.period ?? ''} className={input} /></div>
          <div><label htmlFor="medium" className={label}>Medium</label><input id="medium" name="medium" placeholder="Marble" defaultValue={v.medium ?? ''} className={input} /></div>
          <div><label htmlFor="estimateLow" className={label}>Estimate low (USD)</label><input id="estimateLow" name="estimateLow" type="number" min={1} step={1} defaultValue={v.estimateLow ?? ''} className={input} /></div>
          <div><label htmlFor="estimateHigh" className={label}>Estimate high (USD)</label><input id="estimateHigh" name="estimateHigh" type="number" min={1} step={1} defaultValue={v.estimateHigh ?? ''} className={input} /></div>
        </div>
        <label htmlFor="conditionReport" className={`${label} mt-4`}>Condition report</label>
        <textarea id="conditionReport" name="conditionReport" rows={3} defaultValue={v.conditionReport ?? ''} className={input} />
        <label htmlFor="provenance" className={`${label} mt-4`}>Provenance</label>
        <textarea id="provenance" name="provenance" rows={3} defaultValue={v.provenance ?? ''} className={input} />
        <p className={hint}>All optional. They appear on the lot page and the cards. An estimate is shown beside the price.</p>
      </fieldset>

      <div>
        <PhotosField />
        <label htmlFor="images" className={`${label} mt-4`}>Photos already on the piece (one link per line, optional “ | description”)</label>
        <textarea id="images" name="images" rows={4} defaultValue={v.images} className={`${input} font-mono text-xs`} />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="dropId" className={label}>Drop</label>
          <select id="dropId" name="dropId" defaultValue={v.dropId ?? ''} className={input}>
            <option value="">— Not in a drop yet —</option>
            {drops.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="categoryId" className={label}>Category (back-office only)</label>
          <select id="categoryId" name="categoryId" defaultValue={v.categoryId ?? ''} className={input}>
            <option value="">— None —</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-8 items-start">
        <label className="flex items-center gap-2 text-sm text-s-fg">
          <input type="checkbox" name="published" defaultChecked={v.published} className="w-4 h-4" />
          Show on the website
        </label>
        {locked ? (
          <p className="text-sm text-s-muted">Status: <strong className="text-s-fg">{locked}</strong> (set by checkout)</p>
        ) : (
          <div>
            <label htmlFor="status" className={label}>Status</label>
            <select id="status" name="status" defaultValue={v.status ?? 'available'} className={input}>
              <option value="available">For sale</option>
              <option value="sold">Sold elsewhere</option>
            </select>
          </div>
        )}
      </div>

      <details className="border-t border-s-border pt-4">
        <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.2em] text-s-muted">Shipping details (optional)</summary>
        <div className="grid sm:grid-cols-4 gap-4 mt-4">
          <div><label htmlFor="weight" className={label}>Weight (g)</label><input id="weight" name="weight" type="number" min={0} defaultValue={v.weight ?? ''} className={input} /></div>
          <div><label htmlFor="length" className={label}>Length (cm)</label><input id="length" name="length" type="number" step="0.1" min={0} defaultValue={v.length ?? ''} className={input} /></div>
          <div><label htmlFor="width" className={label}>Width (cm)</label><input id="width" name="width" type="number" step="0.1" min={0} defaultValue={v.width ?? ''} className={input} /></div>
          <div><label htmlFor="height" className={label}>Height (cm)</label><input id="height" name="height" type="number" step="0.1" min={0} defaultValue={v.height ?? ''} className={input} /></div>
          <div><label htmlFor="hsCode" className={label}>HS code</label><input id="hsCode" name="hsCode" defaultValue={v.hsCode ?? ''} className={input} /></div>
          <div><label htmlFor="country" className={label}>Made in (2 letters)</label><input id="country" name="country" maxLength={2} defaultValue={v.country ?? ''} className={input} /></div>
          <div><label htmlFor="sortOrder" className={label}>Order in drop</label><input id="sortOrder" name="sortOrder" type="number" defaultValue={v.sortOrder ?? 0} className={input} /></div>
        </div>
      </details>

      <Msg state={state} />
      <Save>Save piece</Save>
    </form>
  )
}

export function DropForm({ v }: {
  v: { id?: string; title?: string; opensAt?: string; summary?: string | null; coverUrl?: string | null; heroUrl?: string | null }
}) {
  const [state, action] = useFormState(saveDropAction, null)
  return (
    <form action={action} className="space-y-6 max-w-2xl">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <div>
        <label htmlFor="title" className={label}>Drop name</label>
        <input id="title" name="title" defaultValue={v.title} required className={input} />
      </div>
      <div>
        <label htmlFor="opensAt" className={label}>Opens (UTC time)</label>
        <input id="opensAt" name="opensAt" type="datetime-local" defaultValue={v.opensAt} required className={input} />
        <p className={hint}>The shop opens for this drop at this moment. Times are UTC.</p>
      </div>
      <div>
        <label htmlFor="summary" className={label}>Short summary</label>
        <textarea id="summary" name="summary" rows={3} maxLength={320} defaultValue={v.summary ?? ''} className={input} />
      </div>
      <ImageField
        name="cover"
        title="Cover picture (square)"
        hint="The square picture in the drops strip. Empty: the first piece’s photo."
        current={v.coverUrl}
      />
      <ImageField
        name="hero"
        title="Banner picture (wide)"
        hint="The wide picture behind the drop’s name on the home page, the drops page and the drop’s own page. Empty: the cover is used."
        current={v.heroUrl}
      />
      <div>
        <label htmlFor="format" className={label}>How it sells</label>
        <select id="format" disabled defaultValue="fixed_price" className={`${input} opacity-70`}>
          <option value="fixed_price">Fixed price</option>
          <option value="auction" disabled>Auction (coming later)</option>
        </select>
        <p className={hint}>Every drop is fixed price for now. Auctions are planned.</p>
      </div>
      <Msg state={state} />
      <Save>Save drop</Save>
    </form>
  )
}

export function SettingsForm({ values }: { values: Record<string, string> }) {
  const [state, action] = useFormState(saveSettingsAction, null)
  const groups = Array.from(new Set(SLOTS.map((s) => s.group)))
  return (
    <form action={action} className="space-y-14 max-w-3xl">
      {groups.map((group) => (
        <section key={group}>
          <h2 className="font-serif text-3xl text-s-fg mb-6 pb-3 border-b border-s-border">{group}</h2>
          <div className="space-y-8">
            {SLOTS.filter((s) => s.group === group).map((slot) =>
              slot.kind === 'image' ? (
                <ImageField key={slot.key} name={slot.key} title={slot.label} hint={slot.hint} current={values[slot.key]} />
              ) : slot.kind === 'longtext' ? (
                <div key={slot.key}>
                  <label htmlFor={slot.key} className={label}>{slot.label}</label>
                  <textarea id={slot.key} name={slot.key} rows={3} maxLength={400} defaultValue={values[slot.key]} className={input} />
                  <p className={hint}>{slot.hint}</p>
                </div>
              ) : (
                <div key={slot.key}>
                  <label htmlFor={slot.key} className={label}>{slot.label}</label>
                  <input id={slot.key} name={slot.key} maxLength={slot.kind === 'link' ? 300 : 120} defaultValue={values[slot.key]} className={input} />
                  <p className={hint}>{slot.hint}</p>
                </div>
              ),
            )}
          </div>
        </section>
      ))}
      <div className="sticky bottom-0 bg-s-bg border-t border-s-border py-4 flex items-center gap-6">
        <Save>Save settings</Save>
        <Msg state={state} />
      </div>
    </form>
  )
}

export function CategoryImageForm({ id, title, imageUrl }: { id: string; title: string; imageUrl: string | null }) {
  const [state, action] = useFormState(saveCategoryImageAction, null)
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="title" value={title} />
      <ImageField name="image" title="Picture for the home page" hint="Square works best. A category without a picture is not shown on the site." current={imageUrl} />
      <div className="flex items-center gap-4">
        <Save>Save picture</Save>
        <Msg state={state} />
      </div>
    </form>
  )
}
