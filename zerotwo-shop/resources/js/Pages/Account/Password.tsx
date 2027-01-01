import SiteLayout from '../../components/SiteLayout'
import AccountLayout from '../../screens/account/AccountLayout'
import PasswordScreen from '../../screens/account/Password'

export default function Password() {
  return (
    <SiteLayout>
      <AccountLayout>
        <PasswordScreen />
      </AccountLayout>
    </SiteLayout>
  )
}
