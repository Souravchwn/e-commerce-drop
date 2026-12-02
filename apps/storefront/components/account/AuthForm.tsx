'use client'

import Link from 'next/link'
import { useFormState, useFormStatus } from 'react-dom'
import { signUpAction, logInAction, type AuthFormState } from '../../app/account/actions'

const field =
  'w-full px-4 py-3.5 bg-s-bg border border-s-border text-sm text-s-fg placeholder:text-s-muted focus:outline-none focus:border-s-fg transition-colors'
const labelCls = 'block text-2xs uppercase tracking-[0.2em] text-s-muted mb-2'

function Submit({ children }: { children: string }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full bg-s-fg text-s-bg text-xs font-semibold uppercase tracking-[0.2em] py-4 hover:bg-s-red hover:text-white transition-colors duration-300 disabled:opacity-60"
    >
      {pending ? 'One moment…' : children}
    </button>
  )
}

export default function AuthForm({ mode, next }: { mode: 'signup' | 'login'; next?: string }) {
  const [state, action] = useFormState<AuthFormState, FormData>(
    mode === 'signup' ? signUpAction : logInAction,
    null,
  )
  const signup = mode === 'signup'
  const nextQs = next ? `?next=${encodeURIComponent(next)}` : ''

  return (
    <form action={action} className="flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}

      {signup && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="firstName" className={labelCls}>First name</label>
            <input id="firstName" name="firstName" autoComplete="given-name" className={field} />
          </div>
          <div>
            <label htmlFor="lastName" className={labelCls}>Last name</label>
            <input id="lastName" name="lastName" autoComplete="family-name" className={field} />
          </div>
        </div>
      )}

      <div>
        <label htmlFor="email" className={labelCls}>Email</label>
        <input
          id="email" name="email" type="email" required autoComplete="email"
          defaultValue={state?.email} placeholder="you@example.com" className={field}
        />
      </div>

      <div>
        <label htmlFor="password" className={labelCls}>Password</label>
        <input
          id="password" name="password" type="password" required minLength={signup ? 8 : undefined}
          autoComplete={signup ? 'new-password' : 'current-password'} className={field}
        />
        {signup && <p className="mt-2 text-2xs text-s-muted">At least 8 characters.</p>}
      </div>

      {signup && (
        <label className="flex items-start gap-3 text-sm text-s-fg cursor-pointer">
          <input type="checkbox" name="alerts" defaultChecked className="mt-1 w-4 h-4 accent-[var(--red)]" />
          <span>
            Email me before each drop opens
            <span className="block text-2xs text-s-muted mt-0.5">Upcoming drops and previews. Nothing else.</span>
          </span>
        </label>
      )}

      {state?.error && <p className="text-sm text-s-red" role="alert">{state.error}</p>}

      <Submit>{signup ? 'Create account' : 'Log in'}</Submit>

      <p className="text-sm text-s-muted">
        {signup ? 'Already have an account? ' : 'New here? '}
        <Link
          href={`/account/${signup ? 'login' : 'signup'}${nextQs}`}
          className="text-s-fg underline underline-offset-4 hover:text-s-red"
        >
          {signup ? 'Log in' : 'Create an account'}
        </Link>
      </p>
    </form>
  )
}
