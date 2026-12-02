'use server'

import { redirect } from 'next/navigation'
import {
  AuthError, registerCustomer, loginCustomer, setSession, clearSession,
  transferCartToCustomer, getCustomer,
} from '../../lib/customer'
import { isEmail, subscribeToAlerts, unsubscribeFromAlerts } from '../../lib/alerts'

export type AuthFormState = { error: string; email?: string } | null

/** Only same-site relative paths, so `?next=` can't bounce people off-site. */
function safeNext(v: FormDataEntryValue | null) {
  const s = String(v ?? '')
  // Must start with one "/" followed by neither "/" nor "\" (which browsers treat as "//").
  return s.startsWith('/') && s[1] !== '/' && s[1] !== '\\' ? s : '/account'
}

export async function signUpAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email     = String(form.get('email') ?? '').trim().toLowerCase()
  const password  = String(form.get('password') ?? '')
  const firstName = String(form.get('firstName') ?? '').trim().slice(0, 80)
  const lastName  = String(form.get('lastName') ?? '').trim().slice(0, 80)
  const alerts    = form.get('alerts') === 'on'

  if (!isEmail(email))       return { error: 'Enter a valid email address.', email }
  if (password.length < 8)   return { error: 'Use at least 8 characters for your password.', email }
  if (password.length > 128) return { error: 'That password is too long.', email }

  let token: string
  try {
    token = await registerCustomer({ email, password, firstName, lastName })
  } catch (err) {
    if (err instanceof AuthError && /exist/i.test(err.message)) {
      return { error: 'An account with this email already exists. Log in instead.', email }
    }
    console.error('[auth] sign-up failed:', err)
    return { error: 'We couldn’t create your account right now. Please try again.', email }
  }

  setSession(token)
  await transferCartToCustomer(token)
  if (alerts) await subscribeToAlerts(email, 'signup').catch((e) => console.error('[alerts]', e))
  redirect(safeNext(form.get('next')))
}

export async function logInAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email    = String(form.get('email') ?? '').trim().toLowerCase()
  const password = String(form.get('password') ?? '')
  if (!isEmail(email) || !password) return { error: 'Enter your email and password.', email }

  let token: string
  try {
    token = await loginCustomer(email, password)
  } catch (err) {
    // One message for unknown email and wrong password.
    if (!(err instanceof AuthError)) console.error('[auth] login failed:', err)
    return { error: 'That email and password don’t match an account.', email }
  }

  setSession(token)
  await transferCartToCustomer(token)
  redirect(safeNext(form.get('next')))
}

export async function logOutAction() {
  clearSession()
  redirect('/')
}

export async function setAlertsAction(form: FormData) {
  const customer = await getCustomer()
  if (!customer) redirect('/account/login')
  const on = form.get('alerts') === 'on'
  try {
    if (on) await subscribeToAlerts(customer.email, 'signup')
    else    await unsubscribeFromAlerts(customer.email)
  } catch (err) {
    console.error('[alerts] toggle failed:', err)
  }
  redirect('/account')
}
