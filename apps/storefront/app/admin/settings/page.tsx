import { requireAdmin } from '../../../lib/admin'
import { readSettings } from '../../../lib/settings'
import { SettingsForm } from '../forms'
import { H1 } from '../ui'

export default async function SettingsPage() {
  await requireAdmin()
  const values = await readSettings().catch(() => ({} as Record<string, string>))
  return (
    <>
      <H1>Site settings</H1>
      <p className="text-sm text-s-muted max-w-xl mb-10">
        The pictures and short lines that make up the home page and a few other pages. Anything you leave empty falls
        back to a photo of one of your pieces, so the site is never blank. Drop pictures are set on each drop, category
        pictures on the Categories screen.
      </p>
      <SettingsForm values={values} />
    </>
  )
}
