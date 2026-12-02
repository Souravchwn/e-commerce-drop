'use server'

import { query } from '../../lib/db'
import { notifyAdmin } from '../../lib/notify'
import { isEmail } from '../../lib/alerts'

export type ContactState = { ok: boolean; message: string } | null

const TOPICS = ['general', 'order', 'consignment', 'press'] as const

export async function contactAction(_prev: ContactState, form: FormData): Promise<ContactState> {
  if (String(form.get('website') ?? '')) return { ok: true, message: 'Thank you — we’ll reply within 24 hours.' }

  const name    = String(form.get('name') ?? '').trim().slice(0, 120)
  const email   = String(form.get('email') ?? '').trim()
  const message = String(form.get('message') ?? '').trim()
  const topicIn = String(form.get('topic') ?? 'general')
  const topic   = (TOPICS as readonly string[]).includes(topicIn) ? topicIn : 'general'

  if (!name)                return { ok: false, message: 'Please add your name.' }
  if (!isEmail(email))      return { ok: false, message: 'Enter a valid email address so we can reply.' }
  if (message.length < 10)  return { ok: false, message: 'Tell us a little more (at least 10 characters).' }
  if (message.length > 5000) return { ok: false, message: 'Please keep your message under 5,000 characters.' }

  try {
    await query(
      'INSERT INTO contact_messages (name, email, topic, message) VALUES ($1, $2, $3, $4)',
      [name, email, topic, message],
    )
  } catch (err) {
    console.error('[contact] save failed:', err)
    return { ok: false, message: 'We couldn’t send that right now. Please email us directly.' }
  }

  await notifyAdmin(`Contact form · ${topic} · ${name}`, { Name: name, Email: email, Topic: topic, Message: message })
  return { ok: true, message: 'Thank you — we’ll reply within 24 hours.' }
}
