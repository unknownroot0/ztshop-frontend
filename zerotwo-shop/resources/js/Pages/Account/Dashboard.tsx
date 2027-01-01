import SiteLayout from '../../components/SiteLayout'
import AccountLayout from '../../screens/account/AccountLayout'
import AccountDashboardScreen from '../../screens/account/AccountDashboard'

export default function Dashboard() {
  return (
    <SiteLayout>
      <AccountLayout>
        <AccountDashboardScreen />
      </AccountLayout>
    </SiteLayout>
  )
}
