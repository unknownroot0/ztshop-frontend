import AdminSetupPassword from '../../screens/admin/AdminSetupPassword'

/* Public /admin/setup-password entry — the forced first-run password screen
   for signed-in staff whose password_set_at is still NULL. */
export default function SetupPassword() {
  return <AdminSetupPassword />
}
