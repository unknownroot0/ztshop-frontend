import React, { useState } from 'react'
import { NavLink, Outlet, Link, Navigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Package, Shapes, SlidersVertical, Boxes, ShoppingCart, Users, TicketPercent,
  Image, Star, Mail, Truck, CreditCard, Settings, UserCog, ScrollText, LogOut, Store as StoreIcon, ChevronRight,
} from 'lucide-react'
import { useStore } from '../../lib/store'
import { cx } from '../../lib/utils'
import Toasts from '../../components/Toasts'
import { PageHead } from './ui'

const NAV = [
  { to: '/admin', end: true, label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories & Teams', icon: Shapes },
  { to: '/admin/variations', label: 'Size Pricing', icon: SlidersVertical },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Coupons', icon: TicketPercent },
  { to: '/admin/banners', label: 'Banners & Homepage', icon: Image },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
  { to: '/admin/newsletter', label: 'Newsletter', icon: Mail },
  { to: '/admin/shipping', label: 'Shipping', icon: Truck },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/settings', label: 'Store Settings', icon: Settings },
  { to: '/admin/users', label: 'Admin Users', icon: UserCog },
  { to: '/admin/logs', label: 'Activity Logs', icon: ScrollText },
]

function AdminLogin() {
  const { login, users, toast } = useStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const account = users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim())
    const r = login(email, password)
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
            Demo access: <button type="button" onClick={() => { setEmail('admin@zerotwoshop.com'); setPassword('admin123') }} className="text-white underline underline-offset-4">admin@zerotwoshop.com / admin123</button>
          </div>
          <Link to="/" className="mt-5 block text-center text-xs text-neutral-500 hover:text-zred">← Back to storefront</Link>
        </form>
      </div>
    </div>
  )
}


export default function AdminLayout() {
  const { session, logout, toast } = useStore()
  const location = useLocation()

  if (!session) return <AdminLogin />
  if (session.role !== 'admin') return <Navigate to="/" replace />

  const current = NAV.find((n) => n.to === location.pathname)
    ?? NAV.find((n) => location.pathname.startsWith(n.to) && n.to !== '/admin')

  return (
    <div className="flex min-h-screen bg-ink">
      {/* sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-line bg-charcoal max-lg:hidden">
        <Link to="/admin" className="flex items-center gap-2.5 border-b border-line px-5 py-4">
          <span className="grid h-9 w-9 place-items-center bg-zred font-display text-lg">Z2</span>
          <span className="leading-none">
            <span className="block font-display text-base">ZERO TWO</span>
            <span className="block font-cond text-[9px] font-semibold uppercase tracking-[0.35em] text-zred">Admin Console</span>
          </span>
        </Link>
        <nav className="flex-1 overflow-y-auto p-3">
          {NAV.map((item) => (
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
          <button onClick={() => { logout(); toast('Signed out of admin') }} className="mt-2 flex items-center gap-2 text-xs text-neutral-400 hover:text-zred"><LogOut size={14} /> Sign out</button>
        </div>
      </aside>

      {/* main */}
      <div className="flex min-h-screen flex-1 flex-col lg:ml-60">
        {/* mobile nav */}
        <div className="border-b border-line bg-charcoal px-4 py-3 max-lg:sticky max-lg:top-0 max-lg:z-40 max-lg:block lg:hidden">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
            {NAV.map((item) => (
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
          <div className="flex items-center gap-3">
            <span className="chip bg-emerald-500/15 text-emerald-400"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" /> Live demo</span>
            <span className="text-xs text-neutral-500">{session.email}</span>
          </div>
        </header>

        <main className="flex-1 p-6 max-md:p-4">
          <Outlet />
        </main>
        <footer className="border-t border-line px-6 py-4 text-xs text-neutral-600">
          ZERO TWO SHOP admin prototype · all data is demonstration data stored in your browser.
        </footer>
      </div>
      <Toasts />
    </div>
  )
}

export { AdminLogin, PageHead }
