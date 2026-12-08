'use client'

import { useRef, useState } from 'react'

const input = 'w-full bg-transparent border border-s-border px-3 py-2.5 text-sm text-s-fg focus:outline-none focus:border-s-fg'
const label = 'block text-2xs font-semibold uppercase tracking-[0.2em] text-s-muted mb-1.5'

const MAX_SIDE = 2400

/** Shrinks big photos in the browser so they upload quickly and stay under the server's size limit. */
async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
    if (scale === 1 && file.size < 1_500_000) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')?.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.86))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return file
  }
}

/**
 * A picture the owner can upload or paste a link for, with a preview.
 * Posts three fields the server reads together: `<name>File`, `<name>Url`, `<name>Clear`.
 */
export default function ImageField({
  name,
  title,
  hint,
  current,
}: {
  name: string
  title: string
  hint?: string
  current?: string | null
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState(current ?? '')
  const [picked, setPicked] = useState<string | null>(null)
  const [cleared, setCleared] = useState(false)
  const shown = cleared ? null : picked ?? (url || null)

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) { setPicked(null); return }
    const small = await shrink(f)
    if (small !== f && fileRef.current) {
      const dt = new DataTransfer()
      dt.items.add(small)
      fileRef.current.files = dt.files
    }
    setPicked(URL.createObjectURL(small))
    setCleared(false)
  }

  return (
    <div className="grid sm:grid-cols-[200px,1fr] gap-5 items-start">
      <div className="aspect-[4/3] bg-s-bg-sub border border-s-border flex items-center justify-center overflow-hidden">
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="" className="w-full h-full object-cover" />
        ) : (
          <span className="text-xs text-s-muted">No picture</span>
        )}
      </div>
      <div className="space-y-3">
        <p className="text-sm font-semibold text-s-fg">{title}</p>
        {hint && <p className="text-xs text-s-muted -mt-2">{hint}</p>}
        <div>
          <label htmlFor={`${name}File`} className={label}>Upload a picture</label>
          <input
            ref={fileRef}
            id={`${name}File`}
            name={`${name}File`}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={onFile}
            className="text-sm text-s-muted"
          />
        </div>
        <div>
          <label htmlFor={`${name}Url`} className={label}>Or paste a link</label>
          <input
            id={`${name}Url`}
            name={`${name}Url`}
            value={url}
            onChange={(e) => { setUrl(e.target.value); setCleared(false) }}
            placeholder="https://…"
            className={input}
          />
        </div>
        {(current || url || picked) && (
          <label className="flex items-center gap-2 text-sm text-s-fg">
            <input
              type="checkbox"
              name={`${name}Clear`}
              checked={cleared}
              onChange={(e) => setCleared(e.target.checked)}
              className="w-4 h-4"
            />
            Remove this picture
          </label>
        )}
      </div>
    </div>
  )
}
