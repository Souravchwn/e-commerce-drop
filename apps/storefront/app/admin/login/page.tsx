import { redirect } from 'next/navigation'
import { isAdmin } from '../../../lib/admin'
import { LoginForm } from '../forms'
import { H1 } from '../ui'

export default function AdminLoginPage() {
  if (isAdmin()) redirect('/admin')
  return (
    <>
      <H1>Owner area</H1>
      <LoginForm />
    </>
  )
}
