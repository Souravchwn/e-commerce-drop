import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { put } from '@vercel/blob'

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024

const slug = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'image'

/**
 * Stores one owner-uploaded picture in Vercel Blob. Returns its https URL or a plain-words error.
 * On a developer machine with no BLOB_READ_WRITE_TOKEN the file is saved under public/uploads/ instead
 * (git-ignored), so uploads can be tried locally. Production always needs the Blob token.
 */
export async function storeImage(file: File, folder: string, name: string): Promise<{ url?: string; error?: string }> {
  const useDisk = !process.env.BLOB_READ_WRITE_TOKEN && process.env.NODE_ENV !== 'production'
  if (!process.env.BLOB_READ_WRITE_TOKEN && !useDisk) {
    return { error: 'Picture upload isn’t set up yet (BLOB_READ_WRITE_TOKEN). Paste a picture link instead.' }
  }
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return { error: `${file.name}: only JPG, PNG, WebP or AVIF pictures.` }
  if (file.size > MAX_UPLOAD_BYTES) return { error: `${file.name} is over 8 MB. Make it smaller and try again.` }
  const ext = file.type.split('/')[1].replace('jpeg', 'jpg')
  const key = `${folder}/${slug(name)}-${randomUUID().slice(0, 8)}.${ext}`
  if (useDisk) {
    const target = join(process.cwd(), 'public', 'uploads', key)
    await mkdir(join(target, '..'), { recursive: true })
    await writeFile(target, Buffer.from(await file.arrayBuffer()))
    return { url: `/uploads/${key}` }
  }
  const blob = await put(key, file, { access: 'public', contentType: file.type })
  return { url: blob.url }
}
