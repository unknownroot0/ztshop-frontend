import SiteLayout from '../../components/SiteLayout'
import AccountLayout from '../../screens/account/AccountLayout'
import AccountWishlistScreen from '../../screens/account/AccountWishlist'

export default function Wishlist() {
  return (
    <SiteLayout>
      <AccountLayout>
        <AccountWishlistScreen />
      </AccountLayout>
    </SiteLayout>
  )
}
