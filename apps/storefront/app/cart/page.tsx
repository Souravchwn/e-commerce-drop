import Link from 'next/link'
import { readCart } from '../../lib/cart'
import { getPieceForCheckout } from '../../lib/catalog'
import { getCustomer } from '../../lib/customer'
import CartSummary from '../../components/CartSummary'
import PageShell from '../../components/PageShell'

export const metadata = { title: 'Cart' }
export const dynamic = 'force-dynamic'

export default async function CartPage() {
  const cart     = readCart()
  const piece    = cart ? await getPieceForCheckout(cart.productId).catch(() => null) : null
  const customer = await getCustomer()

  return (
    <PageShell
      eyebrow="Cart"
      title={piece ? <>Your <span className="italic text-s-red">piece</span>.</> : <>Nothing here, <span className="italic text-s-red">yet</span>.</>}
      art="leaf"
      width="wide"
    >
      {piece ? (
        <div className="max-w-2xl">
          <CartSummary
            title={piece.title}
            priceCents={Math.round(piece.price * 100)}
            customerEmail={customer?.email ?? ''}
          />
        </div>
      ) : (
        <div className="flex flex-col items-start gap-4">
          <p className="text-md text-s-muted max-w-md">
            Your cart is empty. Pieces are added from the drop while it&rsquo;s open.
          </p>
          <Link
            href="/drop"
            className="bg-s-fg text-s-bg text-xs font-semibold uppercase tracking-[0.2em] px-8 py-4 hover:bg-s-red hover:text-white transition-colors duration-300"
          >
            See the drop
          </Link>
        </div>
      )}
    </PageShell>
  )
}
