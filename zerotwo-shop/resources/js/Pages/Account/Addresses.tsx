import SiteLayout from '../../components/SiteLayout'
import AccountLayout from '../../screens/account/AccountLayout'
import AddressesScreen from '../../screens/account/Addresses'

export default function Addresses() {
  return (
    <SiteLayout>
      <AccountLayout>
        <AddressesScreen />
      </AccountLayout>
    </SiteLayout>
  )
}
