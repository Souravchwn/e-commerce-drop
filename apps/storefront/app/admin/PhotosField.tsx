'use client'

import { useState } from 'react'
import { shrink, TOTAL_BUDGET } from './shrink'

const label = 'block text-2xs font-semibold uppercase tracking-[0.2em] text-s-muted mb-1.5'
const hint = 'text-xs text-s-muted mt-1'

const mb = (n: number) => `${(n / 1_000_000).toFixed(1)} MB`

/**
 * "Add photos" for a piece. Every chosen photo is shrunk in the browser before the form is sent,
 * so several phone photos fit in one request on Vercel. Posts the files as `photos`.
 */
export default function PhotosField() {
  const [note, setNote] = useState<{ text: string; warn: boolean } | null>(null)

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const files = Array.from(input.files ?? [])
    if (!files.length) { setNote(null); return }
    setNote({ text: 'Preparing photos…', warn: false })

    let out = await Promise.all(files.map((f) => shrink(f)))
    let total = out.reduce((n, f) => n + f.size, 0)
    if (total > TOTAL_BUDGET) {
      out = await Promise.all(files.map((f) => shrink(f, 1600, 0.78, true)))
      total = out.reduce((n, f) => n + f.size, 0)
    }

    const dt = new DataTransfer()
    out.forEach((f) => dt.items.add(f))
    input.files = dt.files

    setNote(
      total > TOTAL_BUDGET
        ? { text: `${out.length} photos, ${mb(total)}. That is too much for one save. Add them in two or three batches.`, warn: true }
        : { text: `${out.length} photo${out.length > 1 ? 's' : ''} ready, ${mb(total)}.`, warn: false },
    )
  }

  return (
    <div>
      <label htmlFor="photos" className={label}>Add photos</label>
      <input
        id="photos"
        name="photos"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        onChange={onChange}
        className="text-sm text-s-muted"
      />
      <p className={hint}>The first photo is the cover. JPG, PNG or WebP. Big photos are shrunk automatically.</p>
      {note && <p className={`text-xs mt-1 ${note.warn ? 'text-s-red' : 'text-s-muted'}`}>{note.text}</p>}
    </div>
  )
}
