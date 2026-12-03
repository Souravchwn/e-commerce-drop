import { redirect } from 'next/navigation'
import { getDropState } from '../../lib/drops'

export const revalidate = 60

/** Old URL. Sends visitors to the next drop's sale page. */
export default async function DropRedirect() {
  const { current, shopOpen, upcoming } = await getDropState()
  const target = upcoming[0] ?? (shopOpen ? current : null)
  redirect(target ? `/drops/${target.slug.current}` : '/drops')
}
