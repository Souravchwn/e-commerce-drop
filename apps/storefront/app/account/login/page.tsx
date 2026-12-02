import { redirect } from 'next/navigation'
import { getCustomer } from '../../../lib/customer'
import AuthForm from '../../../components/account/AuthForm'
import AuthLayout from '../AuthLayout'

export const metadata = { title: 'Log in' }

export default async function LogInPage({ searchParams }: { searchParams: { next?: string } }) {
  if (await getCustomer()) redirect('/account')
  return (
    <AuthLayout
      eyebrow="Log in"
      title={<>Welcome <span className="italic text-s-red">back</span>.</>}
      intro="Log in to see your orders and manage drop alerts."
    >
      <AuthForm mode="login" next={searchParams.next} />
    </AuthLayout>
  )
}
