import React, { useState } from 'react'
import { NavLink, Link, Navigate, useLocation, DocumentTitle } from '../../lib/router'
import {
  LayoutDashboard, Package, Shapes, SlidersVertical, Boxes, ShoppingCart, Users, TicketPercent,
  Image, Star, Mail, Truck, CreditCard, Settings, UserCog, ScrollText, LogOut, Store as StoreIcon,
  ChevronRight, ShieldAlert, Lock, Gauge, DatabaseBackup, Search,
} from 'lucide-react'
import { useStore } from '../../lib/store'
import { cx } from '../../lib/utils'
import { SECTION_LABELS } from '../../lib/data'
import type { AdminSection } from '../../lib/types'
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
  { to: '/admin/backups', label: 'Backup Management', icon: DatabaseBackup, section: 'backups' },
]

const DEMO_ACCOUNTS = [
  { email: 'admin@zerotwoshop.com', role: 'Super Admin' },
  { email: 'manager@zerotwoshop.com', role: 'Store Manager' },
  { email: 'catalog@zerotwoshop.com', role: 'Product Manager' },
  { email: 'orders@zerotwoshop.com', role: 'Order Manager' },
  { email: 'content@zerotwoshop.com', role: 'Content Editor' },
  { email: 'support@zerotwoshop.com', role: 'Support Agent' },
  { email: 'viewer@zerotwoshop.com', role: 'Viewer' },
]

function AdminLogin() {
  const { login, users, toast } = useStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const account = users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim())
    const r = login(email, password, 'admin')
    if (!r.ok) { setError(r.error ?? 'Login failed'); return }
    if (account?.role !== 'admin') { setError('This account does not have admin access.'); return }
    toast('Welcome to the ZeroTwo admin panel')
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
            <button className="btn btn-red w-full !py-3.5">Enter Admin Panel</button>
          </div>
          <div className="mt-5 border border-dashed border-zred/40 bg-zred/5 p-3.5 text-xs text-neutral-400">
            Demo access — every role uses password <button type="button" onClick={() => { setEmail('admin@zerotwoshop.com'); setPassword('admin123') }} className="text-white underline underline-offset-4">admin123</button>. Sign in as:
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  key={a.email}
                  type="button"
                  onClick={() => { setEmail(a.email); setPassword('admin123'); setError('') }}
                  className="flex items-center justify-between border border-line bg-charcoal px-2.5 py-1.5 text-left text-[11px] transition-colors hover:border-zred/60"
                >
                  <span className="text-white">{a.role}</span>
                  <span className="text-neutral-500">→</span>
                </button>
              ))}
            </div>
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

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { session, logout, toast, adminRole, canAccess, updateUser, addLog, roleLabelOf, customRoles } = useStore()
  const location = useLocation()
  const [jumpOpen, setJumpOpen] = useState(false)

  if (!session) return <><DocumentTitle /><AdminLogin /></>
  if (session.role !== 'admin') return <Navigate to="/" replace />
  if (session.adminStatus === 'suspended') {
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

  const switchRole = (role: string) => {
    updateUser(session.id, { adminRole: role })
    addLog('user.role_switch', `${session.email} switched demo role → ${roleLabelOf(role)}`)
    toast(`Now viewing as ${roleLabelOf(role)}`, 'info')
  }

  /* built-in roles + admin-defined custom roles (Phase 4) */
  const roleOptions: { id: string; label: string }[] = [
    { id: 'super_admin', label: 'Super Admin' },
    { id: 'store_manager', label: 'Store Manager' },
    { id: 'product_manager', label: 'Product Manager' },
    { id: 'order_manager', label: 'Order Manager' },
    { id: 'content_editor', label: 'Content Editor' },
    { id: 'support_agent', label: 'Support Agent' },
    { id: 'viewer', label: 'Viewer (read-only)' },
    ...customRoles.map((r) => ({ id: r.id, label: `${r.label} (custom)` })),
  ]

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
          {NAV.length > allowedNav.length && (
            <div className="mt-3 border-t border-dashed border-line px-3 pt-3">
              <span className="font-cond text-[9px] uppercase tracking-[0.3em] text-neutral-600">Locked · {NAV.length - allowedNav.length} section{NAV.length - allowedNav.length > 1 ? 's' : ''}</span>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {NAV.filter((n) => !canAccess(n.section)).map((n) => (
                  <span key={n.to} className="chip bg-white/5 text-[9px] text-neutral-600 line-through">{n.label}</span>
                ))}
              </div>
            </div>
          )}
        </nav>
        <div className="border-t border-line p-4">
          <Link to="/" className="flex items-center gap-2 text-xs text-neutral-400 hover:text-zred"><StoreIcon size={14} /> View storefront</Link>
          <button onClick={() => { logout(); toast('Signed out of admin') }} className="mt-2 flex items-center gap-2 text-xs text-neutral-400 hover:text-zred"><LogOut size={14} /> Sign out</button>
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
            <span className="chip bg-emerald-500/15 text-emerald-400 max-lg:hidden"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" /> Live demo</span>
            <select
              value={adminRole}
              onChange={(e) => switchRole(e.target.value)}
              className="field !w-44 !py-1.5 text-xs max-lg:!w-32"
              title="Demo role switcher — instantly preview the console as another role"
            >
              {roleOptions.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
            <span className="hidden text-xs text-neutral-500 xl:block">{session.email}</span>
          </div>
        </header>

        <main className="admin-main min-w-0 flex-1 p-6 max-md:p-4">
          {denied ? <AccessDenied section={requested!.section} /> : children}
        </main>
        <footer className="border-t border-line px-6 py-4 text-xs text-neutral-600">
          ZERO TWO SHOP admin prototype · all data is demonstration data stored in your browser.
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
