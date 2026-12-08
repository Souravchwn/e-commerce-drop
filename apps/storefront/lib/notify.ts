// Owner notifications via Resend. Never throws — a failed email must not fail
// the operation that triggered it, but it is always logged.

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

export async function notifyAdmin(subject: string, rows: Record<string, string | null | undefined>, note?: string) {
  const adminEmail = process.env.ADMIN_EMAIL
  const resendKey  = process.env.RESEND_API_KEY
  const fromEmail  = process.env.RESEND_FROM_EMAIL ?? 'noreply@gallerydrop.com'

  console.warn(`[notify-admin] ${subject}`, rows)
  if (!adminEmail || !resendKey) return

  const table = Object.entries(rows)
    .map(([k, v]) => `<tr><td><strong>${escapeHtml(k)}</strong></td><td>${escapeHtml(v ?? '—')}</td></tr>`)
    .join('')

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method:  'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: fromEmail,
        to:   adminEmail,
        subject,
        html: `<table cellpadding="8" style="border-collapse:collapse;font-family:monospace;">${table}</table>${note ?? ''}`,
      }),
    })
    if (!res.ok) console.error(`[notify-admin] Resend returned ${res.status}`)
  } catch (err) {
    console.error('[notify-admin] Resend request failed:', err)
  }
}
