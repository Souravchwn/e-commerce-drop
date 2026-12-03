'use client'

import { useFormState, useFormStatus } from 'react-dom'
import {
  adminLoginAction, savePieceAction, saveDropAction, type FormState,
} from './actions'

const input = 'w-full bg-transparent border border-s-border px-3 py-2.5 text-sm text-s-fg focus:outline-none focus:border-s-fg'
const label = 'block text-2xs font-semibold uppercase tracking-[0.2em] text-s-muted mb-1.5'
const hint  = 'text-xs text-s-muted mt-1'

function Save({ children = 'Save', busy = 'Saving…' }: { children?: React.ReactNode; busy?: string }) {
  const { pending } = useFormStatus()
  return (
    <button
      disabled={pending}
      className="bg-s-fg text-s-bg px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] hover:bg-s-red transition-colors disabled:opacity-50"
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
    <form action={action} className="space-y-4 max-w-sm">
      <div>
        <label htmlFor="password" className={label}>Owner password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
      </div>
      <Msg state={state} />
      <Save busy="Checking…">Enter</Save>
    </form>
  )
}

type Option = { id: string; title: string }

export interface PieceFormValues {
  id?: string; title?: string; price?: number; description?: string; images?: string
  dropId?: string | null; categoryId?: string | null; published?: boolean; status?: string
  weight?: number | null; length?: string | null; width?: string | null; height?: string | null
  hsCode?: string | null; country?: string | null; sortOrder?: number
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

      <div>
        <label htmlFor="photos" className={label}>Add photos</label>
        <input id="photos" name="photos" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="text-sm text-s-muted" />
        <p className={hint}>The first photo is the cover. JPG, PNG or WebP, up to 8 MB each.</p>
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
  v: { id?: string; title?: string; opensAt?: string; summary?: string | null; coverUrl?: string | null }
}) {
  const [state, action] = useFormState(saveDropAction, null)
  return (
    <form action={action} className="space-y-6 max-w-xl">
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
      <div>
        <label htmlFor="coverUrl" className={label}>Cover image link (optional)</label>
        <input id="coverUrl" name="coverUrl" defaultValue={v.coverUrl ?? ''} placeholder="https://…" className={input} />
        <p className={hint}>Leave empty to use the first piece’s photo.</p>
      </div>
      <Msg state={state} />
      <Save>Save drop</Save>
    </form>
  )
}
