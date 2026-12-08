import { isAdmin } from '../../../../lib/admin'
import { listAlertSubscribers } from '../../../../lib/admin-data'

export const dynamic = 'force-dynamic'

// Guard against spreadsheet formula injection (=, +, -, @) in user-supplied cells.
const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`

export async function GET() {
  if (!await isAdmin()) return new Response('Unauthorized', { status: 401 })
  const rows = (await listAlertSubscribers()).filter((s) => !s.unsubscribed_at)
  const csv = ['email,source,signed_up', ...rows.map((s) =>
    [cell(s.email), cell(s.source), cell(new Date(s.created_at).toISOString())].join(','),
  )].join('\r\n')
  return new Response(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="drop-alert-list.csv"',
      'cache-control': 'no-store',
    },
  })
}
