import { defineRouteConfig } from '@medusajs/admin-sdk'
import { Sparkles } from '@medusajs/icons'
import {
  Badge,
  Button,
  Container,
  Heading,
  Table,
  Text,
} from '@medusajs/ui'
import { useCallback, useEffect, useState } from 'react'

// "Gallery" page in the Medusa Admin sidebar — everything the store owner
// needs beyond the built-in Orders/Products pages, in plain language:
//   1. Wire reservations (see who reserved what, release expired holds)
//   2. One-button Sanity → Medusa catalog sync (for new drops)
//   3. A short "how this store works" cheat sheet

interface Reservation {
  id:             string
  product_id:     string
  product_title:  string
  customer_email: string | null
  status:         string
  expires_at:     string
  created_at:     string
}

const STATUS_LABEL: Record<string, { text: string; color: 'orange' | 'red' | 'green' | 'grey' }> = {
  reserved:   { text: 'Awaiting wire (48h)', color: 'orange' },
  admin_hold: { text: 'Needs your decision', color: 'red' },
  completed:  { text: 'Paid',                color: 'green' },
  released:   { text: 'Released',            color: 'grey' },
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

const GalleryPage = () => {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading,      setLoading]      = useState(true)
  const [error,        setError]        = useState<string | null>(null)
  const [releasing,    setReleasing]    = useState<string | null>(null)
  const [syncing,      setSyncing]      = useState(false)
  const [syncResult,   setSyncResult]   = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const res = await fetch('/admin/gallery/reservations', { credentials: 'include' })
      if (!res.ok) throw new Error(`Could not load reservations (${res.status})`)
      const data = await res.json()
      setReservations(data.reservations ?? [])
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const release = async (r: Reservation) => {
    const ok = window.confirm(
      `Put "${r.product_title}" back on sale?\n\n` +
        'Only do this if you have checked your bank and the wire is definitely NOT coming. ' +
        'If the buyer already sent the money, releasing the piece could sell it twice.',
    )
    if (!ok) return
    setReleasing(r.id)
    try {
      const res = await fetch(`/admin/gallery/reservations/${r.id}/release`, {
        method: 'POST',
        credentials: 'include',
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? `Release failed (${res.status})`)
      await load()
    } catch (err) {
      window.alert((err as Error).message)
    } finally {
      setReleasing(null)
    }
  }

  const sync = async () => {
    setSyncing(true)
    setSyncResult(null)
    try {
      const res = await fetch('/admin/gallery/sync', {
        method: 'POST',
        credentials: 'include',
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? `Sync failed (${res.status})`)
      const parts = [
        data.created?.length ? `Added: ${data.created.join(', ')}` : null,
        data.updated?.length ? `Updated ${data.updated.length} piece(s)` : null,
        ...(data.warnings ?? []),
      ].filter(Boolean)
      setSyncResult(parts.length ? parts.join(' · ') : 'Everything is already up to date.')
    } catch (err) {
      setSyncResult(`Something went wrong: ${(err as Error).message}`)
    } finally {
      setSyncing(false)
    }
  }

  const actionNeeded = reservations.filter((r) => r.status === 'admin_hold').length

  return (
    <div className="flex flex-col gap-y-3">
      {/* ── Wire reservations ──────────────────────────────────────────── */}
      <Container className="divide-y p-0">
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <Heading level="h1">Wire Reservations</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              Pieces of $5,000 and up are paid by bank wire. When a buyer requests
              wire details, the piece is held for 48 hours.
            </Text>
          </div>
          {actionNeeded > 0 && (
            <Badge color="red">{actionNeeded} need{actionNeeded === 1 ? 's' : ''} your decision</Badge>
          )}
        </div>

        {loading ? (
          <Text className="px-6 py-8 text-ui-fg-subtle">Loading…</Text>
        ) : error ? (
          <Text className="px-6 py-8 text-ui-fg-error">
            {error} — is the storefront running?
          </Text>
        ) : reservations.length === 0 ? (
          <Text className="px-6 py-8 text-ui-fg-subtle">
            No wire reservations yet. They will appear here automatically.
          </Text>
        ) : (
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>Piece</Table.HeaderCell>
                <Table.HeaderCell>Buyer</Table.HeaderCell>
                <Table.HeaderCell>Status</Table.HeaderCell>
                <Table.HeaderCell>Wire window ends</Table.HeaderCell>
                <Table.HeaderCell></Table.HeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {reservations.map((r) => {
                const badge = STATUS_LABEL[r.status] ?? { text: r.status, color: 'grey' as const }
                return (
                  <Table.Row key={r.id}>
                    <Table.Cell>{r.product_title}</Table.Cell>
                    <Table.Cell>{r.customer_email ?? '—'}</Table.Cell>
                    <Table.Cell>
                      <Badge color={badge.color}>{badge.text}</Badge>
                    </Table.Cell>
                    <Table.Cell>{formatDate(r.expires_at)}</Table.Cell>
                    <Table.Cell>
                      {r.status === 'admin_hold' && (
                        <Button
                          size="small"
                          variant="danger"
                          isLoading={releasing === r.id}
                          onClick={() => release(r)}
                        >
                          Put back on sale
                        </Button>
                      )}
                    </Table.Cell>
                  </Table.Row>
                )
              })}
            </Table.Body>
          </Table>
        )}
      </Container>

      {/* ── Catalog sync ───────────────────────────────────────────────── */}
      <Container className="p-0">
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <Heading level="h2">Publish new pieces</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              After adding or editing pieces in Sanity Studio, press this button to
              put them in the store. New pieces with status “live” go on sale immediately.
            </Text>
          </div>
          <Button onClick={sync} isLoading={syncing}>
            Sync from Sanity
          </Button>
        </div>
        {syncResult && (
          <Text size="small" className="px-6 pb-4 text-ui-fg-subtle">
            {syncResult}
          </Text>
        )}
      </Container>

      {/* ── Cheat sheet ────────────────────────────────────────────────── */}
      <Container className="px-6 py-4">
        <Heading level="h2">How this store works</Heading>
        <div className="mt-2 flex flex-col gap-y-2">
          <Text size="small" className="text-ui-fg-subtle">
            <b>When something sells</b> — it appears under <b>Orders</b> (left sidebar)
            with the buyer's email and shipping address, and the piece is automatically
            taken off the storefront. Contact the buyer and arrange shipment.
          </Text>
          <Text size="small" className="text-ui-fg-subtle">
            <b>Card sales (under $5,000)</b> — paid instantly. The money is in your
            Stripe account.
          </Text>
          <Text size="small" className="text-ui-fg-subtle">
            <b>Wire sales ($5,000 and up)</b> — the buyer gets bank details and 48
            hours to send the wire. The piece is held (hidden) meanwhile. If the wire
            doesn't arrive in time, you get an email and the piece shows above as
            “Needs your decision”: check your bank first, then either wait or press
            “Put back on sale”.
          </Text>
          <Text size="small" className="text-ui-fg-subtle">
            <b>Adding a new drop</b> — create the piece in Sanity Studio (photos,
            price, drop date, status), then press “Sync from Sanity” above. Pieces
            with a future drop date show a countdown automatically.
          </Text>
        </div>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({
  label: 'Gallery',
  icon: Sparkles,
})

export default GalleryPage
