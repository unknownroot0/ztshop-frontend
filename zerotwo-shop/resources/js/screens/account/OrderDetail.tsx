import React from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronRight, Package, Printer, Truck, CircleCheck, Home, CircleX } from 'lucide-react'
import { useStore } from '../../lib/store'
import { bdt, formatDateTime } from '../../lib/utils'
import { StatusChip } from './AccountDashboard'

const FLOW = ['Placed', 'Confirmed', 'Printing', 'Shipped', 'Delivered'] as const
const ICONS: Record<string, React.ReactNode> = {
  Placed: <Package size={16} />, Confirmed: <CircleCheck size={16} />, Printing: <Printer size={16} />,
  Shipped: <Truck size={16} />, Delivered: <Home size={16} />,
}

export default function OrderDetail() {
  const { id } = useParams()
  const { orders, session } = useStore()
  const order = orders.find((o) => o.id === id && o.userId === session!.id)

  if (!order) {
    return (
      <div className="card p-10 text-center">
        <h2 className="h-display text-2xl">Order not found</h2>
        <Link to="/account/orders" className="btn btn-red mt-6">Back to orders</Link>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <nav className="flex items-center gap-1.5 text-xs text-neutral-500">
        <Link to="/account" className="hover:text-zred">Account</Link>
        <ChevronRight size={12} />
        <Link to="/account/orders" className="hover:text-zred">Orders</Link>
        <ChevronRight size={12} />
        <span className="text-neutral-300">{order.id}</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="num-font text-3xl text-zred">{order.id}</h2>
          <p className="mt-1 text-xs text-neutral-500">Placed {formatDateTime(order.createdAt)} · {order.payment}</p>
        </div>
        <StatusChip status={order.status} />
      </div>

      {/* progress */}
      {order.status !== 'Cancelled' ? (
        <div className="card p-6">
          <div className="flex flex-wrap gap-4">
            {FLOW.map((s, i) => {
              const done = order.timeline.some((t) => t.status === s)
              return (
                <div key={s} className="flex flex-1 items-center gap-2">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border ${done ? 'border-zred bg-zred text-white' : 'border-line text-neutral-600'}`}>{ICONS[s]}</span>
                  <div>
                    <div className={`font-cond text-[11px] font-semibold uppercase tracking-widest ${done ? 'text-white' : 'text-neutral-600'}`}>{s}</div>
                    {done && <div className="text-[10px] text-neutral-500">{formatDateTime(order.timeline.find((t) => t.status === s)!.ts)}</div>}
                  </div>
                  {i < FLOW.length - 1 && <div className={`h-px flex-1 ${done ? 'bg-zred/60' : 'bg-line'}`} />}
                </div>
              )
            })}
          </div>
          {order.timeline.some((t) => t.note) && (
            <ul className="mt-5 space-y-1.5 border-t border-line pt-4 text-xs text-neutral-400">
              {order.timeline.filter((t) => t.note).map((t, i) => (
                <li key={i}><b className="text-white">{t.status}:</b> {t.note}</li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3 border border-zred/40 bg-zred/10 p-4 text-sm text-zred"><CircleX size={18} /> This order was cancelled.</div>
      )}

      {/* items */}
      <div className="card p-6">
        <h3 className="font-cond text-sm font-semibold uppercase tracking-widest text-neutral-300">Items</h3>
        <div className="mt-4 space-y-3">
          {order.items.map((i, idx) => (
            <div key={idx} className="flex flex-wrap items-center justify-between gap-3 border-b border-line/50 pb-3 text-sm last:border-0 last:pb-0">
              <div>
                <span className="font-cond font-semibold uppercase tracking-wide">{i.name}</span>
                <span className="block text-xs text-neutral-500">
                  Size {i.size} · {i.version === 'player' ? 'Player version' : 'Fan version'} · ×{i.qty}
                  {i.customName ? ` · printed “${i.customName} ${i.customNumber ?? ''}”` : ''}
                </span>
              </div>
              <span className="num-font">{bdt(i.unit * i.qty)}</span>
            </div>
          ))}
        </div>
        <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-neutral-400">Subtotal</dt><dd className="num-font">{bdt(order.subtotal)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between text-emerald-400"><dt>Discount {order.coupon ? `(${order.coupon})` : ''}</dt><dd className="num-font">−{bdt(order.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-neutral-400">Shipping</dt><dd className="num-font">{bdt(order.shipping)}</dd></div>
          <div className="flex justify-between border-t border-line pt-3 text-base"><dt className="font-cond font-semibold uppercase">Total</dt><dd className="num-font text-xl text-zred">{bdt(order.total)}</dd></div>
        </dl>
      </div>

      {/* address */}
      <div className="card p-6">
        <h3 className="font-cond text-sm font-semibold uppercase tracking-widest text-neutral-300">Delivery address</h3>
        <p className="mt-3 text-sm leading-relaxed text-neutral-300">
          {order.address.name}<br />{order.address.line1}, {order.address.area}<br />{order.address.city} {order.address.postcode}<br />{order.address.phone}
        </p>
      </div>

      <div className="flex gap-3">
        <Link to="/shop" className="btn btn-dark">Buy again</Link>
        <Link to="/track-order" className="btn btn-ghost">Track externally</Link>
      </div>
    </div>
  )
}
