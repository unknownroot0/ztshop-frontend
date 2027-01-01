import type { ReactNode } from 'react'
import { NavLink, Navigate, Link } from '../../lib/router'
import {
  LayoutDashboard, User, MapPin, Package, Heart, Star, KeyRound, LogOut, ShoppingBag,
} from 'lucide-react'
import { useStore } from '../../lib/store'
import { cx } from '../../lib/utils'
import Toasts from '../../components/Toasts'

const ITEMS = [
  { to: '/account', end: true, label: 'Dashboard', icon: LayoutDashboard },
  { to: '/account/orders', label: 'My Orders', icon: Package },
  { to: '/account/profile', label: 'Profile', icon: User },
  { to: '/account/addresses', label: 'Address Book', icon: MapPin },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/account/reviews', label: 'My Reviews', icon: Star },
  { to: '/account/password', label: 'Password', icon: KeyRound },
]

export default function AccountLayout({ children }: { children: ReactNode }) {
  const { session, logout, toast } = useStore()

  if (!session) return <Navigate to="/login" replace />

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="section-label">My account</span>
          <h1 className="h-display mt-2 text-4xl md:text-5xl">
            Hello, <span className="text-zred">{session.name.split(' ')[0]}</span>
          </h1>
        </div>
        <div className="flex gap-3">
          {session.role === 'admin' && (
            <Link to="/admin" className="btn btn-dark !py-2.5">Admin Panel</Link>
          )}
          <button onClick={() => { logout(); toast('Signed out') }} className="btn btn-ghost !py-2.5"><LogOut size={15} /> Sign out</button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[250px_1fr]">
        {/* sidebar */}
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="card p-5">
            <div className="flex items-center gap-3 border-b border-line pb-4">
              <span className="grid h-12 w-12 place-items-center bg-zred font-display text-xl">{session.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
              <div className="min-w-0">
                <div className="truncate font-cond font-semibold uppercase tracking-wide">{session.name}</div>
                <div className="truncate text-xs text-neutral-500">{session.email}</div>
              </div>
            </div>
            <nav className="mt-4 space-y-1">
              {ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => cx(
                    'flex items-center gap-3 px-3 py-2.5 text-sm transition-all',
                    isActive ? 'bg-zred text-white' : 'text-neutral-400 hover:bg-panel hover:text-white',
                  )}
                >
                  <item.icon size={16} /> {item.label}
                </NavLink>
              ))}
              <Link to="/track-order" className="flex items-center gap-3 px-3 py-2.5 text-sm text-neutral-400 hover:bg-panel hover:text-white">
                <ShoppingBag size={16} /> Track an Order
              </Link>
            </nav>
          </div>
        </aside>

        <div>{children}</div>
      </div>
      <Toasts />
    </div>
  )
}
