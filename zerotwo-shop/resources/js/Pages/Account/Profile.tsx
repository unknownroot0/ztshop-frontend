import SiteLayout from '../../components/SiteLayout'
import AccountLayout from '../../screens/account/AccountLayout'
import ProfileScreen from '../../screens/account/Profile'

export default function Profile() {
  return (
    <SiteLayout>
      <AccountLayout>
        <ProfileScreen />
      </AccountLayout>
    </SiteLayout>
  )
}
