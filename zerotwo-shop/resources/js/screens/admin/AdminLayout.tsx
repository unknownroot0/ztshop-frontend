import React, { useEffect, useState } from 'react'
import { NavLink, Link, Navigate, useLocation, DocumentTitle } from '../../lib/router'
import { usePage, router } from '@inertiajs/react'
import {
  LayoutDashboard, Package, Shapes, SlidersVertical, Boxes, ShoppingCart, Users, TicketPercent,
  Image, Star, Mail, Truck, CreditCard, Settings, UserCog, ScrollText, LogOut, Store as StoreIcon,
  ChevronRight, ShieldAlert, Lock, Gauge, Search,
} from 'lucide-react'
import { useStore } from '../../lib/store'
import { cx } from '../../lib/utils'
import { SECTION_LABELS } from '../../lib/data'
import type { AdminSection } from '../../lib/types'
import { serverLogin, serverBootstrap, serverLogout } from '../../lib/api'
import Toasts from '../../components/Toasts'
import { PageHead } from './ui'
import QuickJump from './QuickJump'

const NAV: { to: string; end?: boolean; label: string; icon: React.ElementType; section: AdminSection }[] = [
  { to: '/admin', end: true, label: 'Overview', icon: LayoutDashboard, section: 'overview' },
  { to: '/admin/products', label: 'Products', icon: Package, section: 'products' },
  { to: '/admin/categories', label: 'Categories & Teams', icon: Shapes, section: 'categories' },
  { to: '/admin/variations', label: 'Size Pricing', icon: SlidersVertical, section: 'variations' },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes, section: 'inventory' },
  { to: '/admin/limits', label: 'Cart & Purchase Limits', icon: Gauge, section: 'limits' },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart, section: 'orders' },
  { to: '/admin/customers', label: 'Customers', icon: Users, section: 'customers' },
  { to: '/admin/coupons', label: 'Coupons', icon: TicketPercent, section: 'coupons' },
  { to: '/admin/banners', label: 'Banners & Homepage', icon: Image, section: 'banners' },
  { to: '/admin/reviews', label: 'Reviews', icon: Star, section: 'reviews' },
  { to: '/admin/newsletter', label: 'Newsletter', icon: Mail, section: 'newsletter' },
  { to: '/admin/shipping', label: 'Shipping', icon: Truck, section: 'shipping' },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard, section: 'payments' },
  { to: '/admin/settings', label: 'Store Settings', icon: Settings, section: 'settings' },
  { to: '/admin/users', label: 'Admin Users', icon: UserCog, section: 'users' },
  { to: '/admin/logs', label: 'Activity Logs', icon: ScrollText, section: 'logs' },
]

function AdminSetup() {
  /* Hosting first-run setup — every seeded staff account ships with an unusable
     random password, so the very first /admin visitor (the owning Super Admin)
     proves server access with ADMIN_SETUP_TOKEN (.env) and claims a real
     password. WordPress install.php semantics, minus the open-to-the-internet
     footgun. Falls back to the offline demo bootstrap when the API is down. */
  const { bootstrapAdmin, toast } = useStore()
  const page = usePage() as unknown as { props: { bootstrapEmails?: string[]; setupTokenConfigured?: boolean } }
  const emails = page.props.bootstrapEmails ?? []
  const tokenConfigured = page.props.setupTokenConfigured ?? false
  const [email, setEmail] = useState('')
  const [token, setToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password !== confirm) { setError('Passwords do not match.'); return }
    setBusy(true)
    const r = await serverBootstrap(email.trim(), token.trim(), password)
    setBusy(false)
    if (r === null) {
      // API unreachable — offline demo bootstrap (localStorage only).
      const d = bootstrapAdmin('Super Admin', email, password)
      if (!d.ok) { setError(d.error ?? 'Setup failed'); return }
      toast('Demo admin created — welcome to ZeroTwo (offline mode)')
      return
    }
    if (!r.ok) { setError(r.error); return }
    toast('Super Admin password set — welcome to ZeroTwo')
    router.visit('/admin')
  }

  return (
    <div className="grid min-h-screen place-items-center bg-ink px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center bg-zred font-display text-xl">Z2</span>
          <span className="leading-none">
            <span className="block font-display text-xl">ZERO TWO</span>
            <span className="block font-cond text-[10px] font-semibold uppercase tracking-[0.42em] text-zred">Admin Console</span>
          </span>
        </Link>
        <form onSubmit={submit} className="card p-7">
          <h1 className="h-display text-2xl">Claim the <span className="text-zred">Admin Console</span></h1>
          <p className="mt-2 text-sm text-neutral-400">
            First run — no admin password has been set yet. Prove server access with the
            <b className="text-white"> ADMIN_SETUP_TOKEN </b> from your <code className="text-neutral-300">.env</code>, then set your
            Super Admin password. Afterwards you issue passwords to the rest of the team from Admin&nbsp;Users.
          </p>
          <div className="mt-6 space-y-4">
            {emails.length > 0 ? (
              <select value={email} onChange={(e) => setEmail(e.target.value)} className="field" required>
                <option value="" disabled>Super Admin email</option>
                {emails.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            ) : (
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Super Admin email" className="field" required />
            )}
            <input value={token} onChange={(e) => setToken(e.target.value)} placeholder="ADMIN_SETUP_TOKEN from .env" className="field" required autoComplete="off" />
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="New password (min 10, letters + numbers)" minLength={10} className="field" required />
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} type="password" placeholder="Confirm password" className="field" required />
            {!tokenConfigured && (
              <p className="border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-400">
                ADMIN_SETUP_TOKEN is not set in .env on the server — the setup endpoint is disabled until it is.
              </p>
            )}
            {error && <p className="border border-zred/40 bg-zred/10 p-3 text-sm text-zred">{error}</p>}
            <button disabled={busy} className="btn btn-red w-full !py-3.5 disabled:opacity-50">{busy ? 'Setting up…' : 'Set password & open console'}</button>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-neutral-600">
            The token is only asked for once — after this the console uses normal sign-in. Keep the password private;
            it is never displayed again.
          </p>
          <Link to="/" className="mt-5 block text-center text-xs text-neutral-500 hover:text-zred">← Back to storefront</Link>
        </form>
      </div>
    </div>
  )
}

function AdminLogin() {
  /* Server-first sign-in: POST /api/auth/login (session + CSRF). The offline
     demo path only runs when the API is unreachable (r === null). */
  const { login, toast } = useStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const r = await serverLogin(email.trim(), password)
    setBusy(false)
    if (r === null) {
      // API unreachable — demo/localStorage fallback for offline development.
      const d = login(email, password, 'admin')
      if (!d.ok) { setError(d.error ?? 'Login failed'); return }
      toast('Signed in (offline demo mode)')
      return
    }
    if (!r.ok) { setError(r.error); return }
    toast(r.mustSetPassword ? 'Welcome — set your own password to continue' : 'Welcome to the ZeroTwo admin panel')
    router.visit(r.mustSetPassword ? '/admin/setup-password' : '/admin')
  }

  return (
    <div className="grid min-h-screen place-items-center bg-ink px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center bg-zred font-display text-xl">Z2</span>
          <span className="leading-none">
            <span className="block font-display text-xl">ZERO TWO</span>
            <span className="block font-cond text-[10px] font-semibold uppercase tracking-[0.42em] text-zred">Admin Console</span>
          </span>
        </Link>
        <form onSubmit={submit} className="card p-7">
          <h1 className="h-display text-2xl">Admin Sign In</h1>
          <div className="mt-6 space-y-4">
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Admin email" className="field" required />
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="Password" className="field" required />
            {error && <p className="border border-zred/40 bg-zred/10 p-3 text-sm text-zred">{error}</p>}
            <button disabled={busy} className="btn btn-red w-full !py-3.5 disabled:opacity-50">{busy ? 'Signing in…' : 'Enter Admin Panel'}</button>
          </div>
          <Link to="/" className="mt-5 block text-center text-xs text-neutral-500 hover:text-zred">← Back to storefront</Link>
        </form>
      </div>
    </div>
  )
}

function AccessDenied({ section }: { section: AdminSection }) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <span className="mx-auto grid h-16 w-16 place-items-center border border-zred/40 bg-zred/10 text-zred"><Lock size={30} /></span>
      <h1 className="h-display mt-6 text-4xl">Access <span className="text-zred">Restricted</span></h1>
      <p className="mt-3 text-sm leading-relaxed text-neutral-400">
        Your role does not include permission for <b className="text-white">“{SECTION_LABELS[section]}”</b>.
        Super Admin can grant access from Admin Users → Roles &amp; Permissions.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to="/admin" className="btn btn-red">Back to Overview</Link>
        <Link to="/admin/users" className="btn btn-ghost">View permissions</Link>
      </div>
    </div>
  )
}

type ServerUserProps = {
  id: number; name: string; email: string; role: 'customer' | 'admin'
  adminRole: string | null; adminStatus: string | null; mustSetPassword?: boolean
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { session, logout, syncServerUser, toast, adminRole, canAccess, roleLabelOf } = useStore()
  const location = useLocation()
  const [jumpOpen, setJumpOpen] = useState(false)

  /* Server truth from Inertia shared props (Laravel session). Mirror it into
     the store so adminRole/canAccess/identity work for real sessions; the
     demo session remains the fallback for offline development. */
  const page = usePage() as unknown as { props: { auth?: { user: ServerUserProps | null }; needsBootstrap?: boolean } }
  const serverUser = page.props.auth?.user ?? null
  const needsBootstrap = page.props.needsBootstrap ?? false

  useEffect(() => {
    syncServerUser(serverUser)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverUser?.id])

  /* Forced first-run password setup — server middleware redirects here for
     direct visits; this Navigate covers client-side navigation. */
  if (serverUser?.mustSetPassword) {
    return <><DocumentTitle /><Navigate to="/admin/setup-password" replace /></>
  }

  if (needsBootstrap && !serverUser) return <><DocumentTitle /><AdminSetup /></>
  if (!serverUser && !session) return <><DocumentTitle /><AdminLogin /></>
  if ((serverUser ?? session)!.role !== 'admin') return <Navigate to="/" replace />
  if ((serverUser?.adminStatus ?? session?.adminStatus) === 'suspended') {
    return (
      <div className="grid min-h-screen place-items-center bg-ink px-4 text-center">
        <DocumentTitle />
        <div className="max-w-md">
          <span className="mx-auto grid h-16 w-16 place-items-center border border-red-500/40 bg-red-500/10 text-red-400"><ShieldAlert size={30} /></span>
          <h1 className="h-display mt-6 text-4xl">Account <span className="text-zred">Suspended</span></h1>
          <p className="mt-3 text-sm text-neutral-400">This admin account has been suspended by a Super Admin. Access to the console is blocked.</p>
          <button onClick={() => { logout(); toast('Signed out') }} className="btn btn-red mt-8">Sign out</button>
        </div>
      </div>
    )
  }

  const allowedNav = NAV.filter((n) => canAccess(n.section))
  const current = allowedNav.find((n) => n.to === location.pathname)
    ?? allowedNav.find((n) => location.pathname.startsWith(n.to) && n.to !== '/admin')
  const requested = NAV.find((n) => n.to === location.pathname)
    ?? NAV.find((n) => location.pathname.startsWith(n.to) && n.to !== '/admin')
  const denied = requested && !canAccess(requested.section)

  return (
    <div className="flex min-h-screen bg-ink">
      <DocumentTitle />
      {/* sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-line bg-charcoal max-lg:hidden">
        <Link to="/admin" className="flex items-center gap-2.5 border-b border-line px-5 py-4">
          <span className="grid h-9 w-9 place-items-center bg-zred font-display text-lg">Z2</span>
          <span className="leading-none">
            <span className="block font-display text-base">ZERO TWO</span>
            <span className="block font-cond text-[9px] font-semibold uppercase tracking-[0.35em] text-zred">Admin Console</span>
          </span>
        </Link>
        <div className="border-b border-line px-5 py-3">
          <span className="font-cond text-[9px] uppercase tracking-[0.3em] text-neutral-500">Active role</span>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="chip bg-zred/15 text-zred !text-[10px]"><ShieldAlert size={11} /> {roleLabelOf(adminRole)}</span>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          {allowedNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => cx(
                'mb-0.5 flex items-center gap-3 px-3 py-2.5 text-[13px] transition-all',
                isActive ? 'bg-zred text-white' : 'text-neutral-400 hover:bg-panel hover:text-white',
              )}
            >
              <item.icon size={15} /> {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line p-4">
          <Link to="/" className="flex items-center gap-2 text-xs text-neutral-400 hover:text-zred"><StoreIcon size={14} /> View storefront</Link>
          <button
            onClick={() => {
              void serverLogout().finally(() => {
                logout()
                toast('Signed out of admin')
                router.visit('/admin/login')
              })
            }}
            className="mt-2 flex items-center gap-2 text-xs text-neutral-400 hover:text-zred"
          ><LogOut size={14} /> Sign out</button>
        </div>
      </aside>

      {/* main */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:ml-60">
        {/* mobile nav */}
        <div className="border-b border-line bg-charcoal px-4 py-3 max-lg:sticky max-lg:top-0 max-lg:z-40 max-lg:block lg:hidden">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
            {allowedNav.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end}
                className={({ isActive }) => cx('chip whitespace-nowrap border', isActive ? 'border-zred bg-zred text-white' : 'border-line text-neutral-400')}>
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>

        <header className="flex items-center justify-between border-b border-line px-6 py-4 max-md:px-4">
          <div className="flex items-center gap-2 text-sm text-neutral-400">
            <Link to="/admin" className="hover:text-white">Admin</Link>
            {current && current.to !== '/admin' && (<><ChevronRight size={13} /><span className="text-white">{current.label}</span></>)}
          </div>
          <div className="flex items-center gap-3 max-lg:gap-2">
            <button
              onClick={() => setJumpOpen(true)}
              title="Quick jump — sections, orders, products (⌘K / Ctrl-K)"
              className="grid h-8 w-8 place-items-center border border-line text-neutral-400 transition-colors hover:border-zred hover:text-white"
            >
              <Search size={14} />
            </button>
            <span className="hidden text-xs text-neutral-500 xl:block">{session!.email}</span>
          </div>
        </header>

        <main className="admin-main min-w-0 flex-1 p-6 max-md:p-4">
          {denied ? <AccessDenied section={requested!.section} /> : children}
        </main>
        <footer className="border-t border-line px-6 py-4 text-xs text-neutral-600">
          ZERO TWO SHOP admin console · signed in as {session!.email} ({roleLabelOf(adminRole)})
        </footer>
      </div>
      <QuickJump
        sections={allowedNav.map((n) => ({ to: n.to, label: n.label, icon: n.icon }))}
        open={jumpOpen}
        setOpen={setJumpOpen}
      />
      <Toasts />
    </div>
  )
}

export { AdminLogin, PageHead }
