import { Link } from 'react-router-dom'
import { Package, Heart, Star, Wallet, ArrowRight } from 'lucide-react'
import { useStore } from '../../lib/store'
import { bdt, formatDate, cx } from '../../lib/utils'

const STATUS_COLORS: Record<string, string> = {
  Pending: 'bg-amber-500/15 text-amber-400',
  Confirmed: 'bg-blue-500/15 text-blue-400',
  Printing: 'bg-purple-500/15 text-purple-400',
  Shipped: 'bg-cyan-500/15 text-cyan-400',
  Delivered: 'bg-emerald-500/15 text-emerald-400',
  Cancelled: 'bg-zred/15 text-zred',
}

export const StatusChip = ({ status }: { status: string }) => (
  <span className={cx('chip', STATUS_COLORS[status] ?? 'bg-white/10 text-white')}>{status}</span>
)

export default function AccountDashboard() {
  const { session, orders, wishlist, reviews } = useStore()
  const myOrders = orders.filter((o) => o.userId === session!.id)
  const myReviews = reviews.filter((r) => r.name === session!.name)
  const spent = myOrders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0)
  const active = myOrders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status))

  return (
    <div className="space-y-8">
      {/* stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          [Package, myOrders.length, 'Total orders', '/account/orders'],
          [Wallet, bdt(spent), 'Lifetime spend', '/account/orders'],
          [Heart, wishlist.length, 'Wishlist items', '/account/wishlist'],
          [Star, myReviews.length, 'Reviews written', '/account/reviews'],
        ].map(([Icon, v, l, to]: any) => (
          <Link key={l} to={to} className="card group p-5 transition-all hover:border-zred/50">
            <span className="grid h-10 w-10 place-items-center bg-zred/15 text-zred"><Icon size={18} /></span>
            <div className="num-font mt-4 text-2xl">{v}</div>
            <div className="mt-1 font-cond text-[11px] uppercase tracking-[0.2em] text-neutral-500">{l}</div>
          </Link>
        ))}
      </div>

      {/* recent orders */}
      <div className="card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl">RECENT ORDERS</h2>
          <Link to="/account/orders" className="text-xs font-semibold uppercase tracking-widest text-zred">View all →</Link>
        </div>
        <div className="mt-4 space-y-3">
          {myOrders.slice(0, 3).map((o) => (
            <Link key={o.id} to={`/account/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 border border-line p-4 transition-all hover:border-zred/50">
              <div>
                <span className="num-font text-lg">{o.id}</span>
                <span className="block text-xs text-neutral-500">{formatDate(o.createdAt)} · {o.items.length} item(s) · {o.payment}</span>
              </div>
              <div className="flex items-center gap-4">
                <StatusChip status={o.status} />
                <span className="num-font">{bdt(o.total)}</span>
                <ArrowRight size={15} className="text-neutral-500" />
              </div>
            </Link>
          ))}
          {myOrders.length === 0 && (
            <p className="p-6 text-center text-sm text-neutral-500">No orders yet. <Link to="/shop" className="text-zred">Start shopping →</Link></p>
          )}
        </div>
      </div>

      {/* active tracker + quick links */}
      {active.length > 0 && (
        <div className="card p-6">
          <h2 className="font-display text-xl">IN PROGRESS</h2>
          <div className="mt-4 space-y-3">
            {active.map((o) => (
              <div key={o.id} className="flex items-center gap-4">
                <span className="num-font w-24 shrink-0">{o.id}</span>
                <div className="h-1.5 flex-1 bg-panel2">
                  <div className="h-full bg-zred" style={{ width: `${Math.min(100, (o.timeline.length / 5) * 100)}%` }} />
                </div>
                <StatusChip status={o.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
