import SiteLayout from '../../components/SiteLayout'
import AccountLayout from '../../screens/account/AccountLayout'
import AccountReviewsScreen from '../../screens/account/AccountReviews'

export default function Reviews() {
  return (
    <SiteLayout>
      <AccountLayout>
        <AccountReviewsScreen />
      </AccountLayout>
    </SiteLayout>
  )
}
