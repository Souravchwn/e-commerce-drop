'use client'

import { useFormState, useFormStatus } from 'react-dom'
import Select from './ui/Select'
import { contactAction, type ContactState } from '../app/contact/actions'

const field =
  'w-full px-4 py-3.5 bg-s-bg border border-s-border text-sm text-s-fg placeholder:text-s-muted focus:outline-none focus:border-s-fg transition-colors'
const labelCls = 'block text-2xs uppercase tracking-[0.2em] text-s-muted mb-2'

function Submit() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="bg-s-fg text-s-bg text-xs font-semibold uppercase tracking-[0.2em] px-8 py-4 hover:opacity-80 transition-colors duration-300 disabled:opacity-60"
    >
      {pending ? 'Sending…' : 'Send message'}
    </button>
  )
}

export default function ContactForm() {
  const [state, action] = useFormState<ContactState, FormData>(contactAction, null)

  if (state?.ok) {
    return <p className="font-serif text-3xl italic text-s-fg" role="status">{state.message}</p>
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="hidden" aria-hidden="true">
        <label>Website <input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="c-name" className={labelCls}>Name</label>
          <input id="c-name" name="name" required autoComplete="name" className={field} />
        </div>
        <div>
          <label htmlFor="c-email" className={labelCls}>Email</label>
          <input id="c-email" name="email" type="email" required autoComplete="email" className={field} />
        </div>
      </div>
      <div>
        <label htmlFor="c-topic" className={labelCls}>About</label>
        <Select id="c-topic" name="topic" className={field} defaultValue="general"
          options={[
            { value: 'general', label: 'A general question' }, { value: 'order', label: 'An order or shipping' },
            { value: 'consignment', label: 'Selling or consigning a piece' }, { value: 'press', label: 'Press' },
          ]} />
      </div>
      <div>
        <label htmlFor="c-message" className={labelCls}>Message</label>
        <textarea id="c-message" name="message" required rows={6} maxLength={5000} className={`${field} resize-y`} />
      </div>
      {state && !state.ok && <p className="text-sm text-s-red" role="alert">{state.message}</p>}
      <div><Submit /></div>
    </form>
  )
}
