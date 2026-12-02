'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { subscribeAlertsAction, type AlertFormState } from '../../app/alerts/actions'

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex-shrink-0 bg-s-red text-white text-xs font-semibold uppercase tracking-[0.2em] px-6 py-4 hover:bg-s-fg hover:text-s-bg transition-colors duration-300 disabled:opacity-60"
    >
      {pending ? 'Adding…' : label}
    </button>
  )
}

/** Email-only drop alert form, saved by a server action (no third-party embed). */
export default function AlertSignup({
  source = 'alerts_page',
  label = 'Notify me',
  className = '',
  tone = 'default',
}: {
  source?:    'alerts_page' | 'drop_page'
  label?:     string
  className?: string
  /** 'inverted' for use on the dark (bg-s-fg) band */
  tone?:      'default' | 'inverted'
}) {
  const [state, action] = useFormState<AlertFormState, FormData>(subscribeAlertsAction, null)
  const inv = tone === 'inverted'

  if (state?.ok) {
    return (
      <p className={`font-serif text-2xl italic ${inv ? 'text-s-bg' : 'text-s-fg'} ${className}`} role="status">
        {state.message}
      </p>
    )
  }

  return (
    <form action={action} className={className} noValidate>
      <input type="hidden" name="source" value={source} />
      <div className="hidden" aria-hidden="true">
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <label htmlFor={`alert-email-${source}`} className="sr-only">Email address</label>
        <input
          id={`alert-email-${source}`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className={[
            'flex-1 min-w-0 px-4 py-4 border text-sm placeholder:text-s-muted focus:outline-none focus:border-s-red transition-colors',
            inv ? 'bg-transparent border-s-bg text-s-bg' : 'bg-s-bg border-s-fg text-s-fg',
          ].join(' ')}
        />
        <Submit label={label} />
      </div>
      {state && !state.ok && <p className="mt-2 text-xs text-s-red" role="alert">{state.message}</p>}
      <p className={`mt-3 text-2xs ${inv ? 'text-s-bg opacity-70' : 'text-s-muted'}`}>
        One email before each drop opens. Unsubscribe any time. See our{' '}
        <a href="/privacy" className="underline underline-offset-2 hover:text-s-red">privacy policy</a>.
      </p>
    </form>
  )
}
