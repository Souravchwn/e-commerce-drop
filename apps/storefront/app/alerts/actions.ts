'use server'

import { isEmail, subscribeToAlerts } from '../../lib/alerts'

export type AlertFormState = { ok: boolean; message: string } | null

export async function subscribeAlertsAction(_prev: AlertFormState, form: FormData): Promise<AlertFormState> {
  // Honeypot: real people never fill this hidden field.
  if (String(form.get('website') ?? '')) return { ok: true, message: 'You’re on the list.' }

  const email  = String(form.get('email') ?? '').trim()
  const source = form.get('source') === 'drop_page' ? 'drop_page' : 'alerts_page'
  if (!isEmail(email)) return { ok: false, message: 'Enter a valid email address.' }

  try {
    await subscribeToAlerts(email, source)
  } catch (err) {
    console.error('[alerts] subscribe failed:', err)
    return { ok: false, message: 'Something went wrong — please try again.' }
  }
  // Same reply whether or not the address was already on the list.
  return { ok: true, message: 'You’re on the list. We’ll email you before the next drop opens.' }
}
