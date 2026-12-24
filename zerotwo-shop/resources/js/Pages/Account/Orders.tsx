import SiteLayout from '../../components/SiteLayout'
import AccountLayout from '../../screens/account/AccountLayout'
import OrdersScreen from '../../screens/account/Orders'

export default function Orders() {
  return (
    <SiteLayout>
      <AccountLayout>
        <OrdersScreen />
      </AccountLayout>
    </SiteLayout>
  )
}
