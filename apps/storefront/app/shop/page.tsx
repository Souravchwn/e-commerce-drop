import { redirect } from 'next/navigation'
import { getDropState } from '../../lib/drops'

export const revalidate = 60

/** Old URL. The shop is the open drop; between drops it points at the drops list. */
export default async function ShopRedirect() {
  const { current, shopOpen } = await getDropState()
  redirect(shopOpen && current ? `/drops/${current.slug.current}` : '/drops')
}
