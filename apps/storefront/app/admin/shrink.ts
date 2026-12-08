// Browser-side picture shrinking for the owner's upload fields. Big phone photos are scaled down and
// re-encoded as JPEG so they upload quickly and stay under the host's request size limit
// (Vercel allows about 4.5 MB per request; the server action limit is 4 MB, see next.config.mjs).

export const MAX_SIDE = 2400
/** Keep the whole request comfortably under the 4 MB server action limit. */
export const TOTAL_BUDGET = 3_600_000

export async function shrink(file: File, maxSide = MAX_SIDE, quality = 0.86, alwaysRecode = false): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
    if (!alwaysRecode && scale === 1 && file.size < 1_500_000) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')?.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return file
  }
}
