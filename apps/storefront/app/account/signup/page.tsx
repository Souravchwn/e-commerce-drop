import { redirect } from 'next/navigation'
import { getCustomer } from '../../../lib/customer'
import AuthForm from '../../../components/account/AuthForm'
import AuthLayout from '../AuthLayout'

export const metadata = { title: 'Sign up' }

export default async function SignUpPage({ searchParams }: { searchParams: { next?: string } }) {
  if (await getCustomer()) redirect('/account')
  return (
    <AuthLayout
      eyebrow="Create an account"
      title={<>Join the <span className="italic text-s-red">gallery</span>.</>}
      intro="Save your details for faster checkout, see your orders in one place, and get an email before each drop opens."
    >
      <AuthForm mode="signup" next={searchParams.next} />
    </AuthLayout>
  )
}
