import { redirect } from 'next/navigation'
import { isAdmin } from '../../../lib/admin'
import { LoginForm } from '../forms'

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect('/admin')
  return (
    <div className="w-full max-w-sm">
      <p className="font-serif text-2xl text-s-fg">Galeria Xolo</p>
      <h1 className="mt-6 font-serif text-4xl text-s-fg">Owner sign in</h1>
      <p className="mt-2 mb-8 text-sm text-s-muted">For the people who run the gallery.</p>
      <LoginForm />
    </div>
  )
}
