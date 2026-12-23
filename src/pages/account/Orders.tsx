import { Link } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { bdt, formatDate, cx } from '../../lib/utils'
import { StatusChip } from './AccountDashboard'

export default function Orders() {
  const { session, orders } = useStore()
  const myOrders = orders.filter((o) => o.userId === session!.id)

  return (
    <div className="space-y-5">
      <h2 className="font-display text-xl">MY ORDERS</h2>
      {myOrders.length === 0 && (
        <p className="card p-8 text-center text-sm text-neutral-500">No orders yet. <Link to="/shop" className="text-zred">Start shopping →</Link></p>
      )}
      {myOrders.map((o) => (
        <Link key={o.id} to={`/account/orders/${o.id}`} className="card block p-5 transition-all hover:border-zred/50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <span className="num-font text-xl">{o.id}</span>
              <StatusChip status={o.status} />
            </div>
            <div className="text-right">
              <span className="num-font text-xl text-zred">{bdt(o.total)}</span>
              <span className="block text-xs text-neutral-500">{formatDate(o.createdAt)}</span>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <div className="flex flex-wrap gap-2 text-xs">
              {o.items.map((i, idx) => (
                <span key={idx} className={cx('chip bg-panel2 text-neutral-300')}>
                  {i.name.split(' ').slice(0, 3).join(' ')} · {i.size} ×{i.qty}
                </span>
              ))}
            </div>
            <span className="text-xs font-semibold uppercase tracking-widest text-zred">View details →</span>
          </div>
        </Link>
      ))}
    </div>
  )
}
