import { DocumentTitle } from '../../lib/router'
import { AdminLogin } from '../../screens/admin/AdminLayout'

/* Public /admin/login entry — rendered by PageController::adminLogin when the
   server-side auth guard redirects an unauthenticated visitor. */
export default function Login() {
  return (
    <>
      <DocumentTitle />
      <AdminLogin />
    </>
  )
}
