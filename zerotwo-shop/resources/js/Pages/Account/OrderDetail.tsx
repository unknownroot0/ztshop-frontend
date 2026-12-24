import SiteLayout from '../../components/SiteLayout'
import AccountLayout from '../../screens/account/AccountLayout'
import OrderDetailScreen from '../../screens/account/OrderDetail'

export default function OrderDetail() {
  return (
    <SiteLayout>
      <AccountLayout>
        <OrderDetailScreen />
      </AccountLayout>
    </SiteLayout>
  )
}
