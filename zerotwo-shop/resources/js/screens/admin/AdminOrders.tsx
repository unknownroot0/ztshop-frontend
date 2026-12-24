import {  useMemo, useState  } from 'react'
import { Search, Eye, ShoppingBag } from 'lucide-react'
import { useStore } from '../../lib/store'
import { bdt, formatDate, formatDateTime, cx } from '../../lib/utils'
import { PageHead, TH, TD, TableWrap, Drawer, EmptyState, EmptyRow } from './ui'
import type { Order, OrderStatus } from '../../lib/types'

const STATUSES: OrderStatus[] = ['Pending', 'Confirmed', 'Printing', 'Shipped', 'Delivered', 'Cancelled']
const COLOR: Record<string, string> = {
  Pending: '#f59e0b', Confirmed: '#3b82f6', Printing: '#a855f7', Shipped: '#06b6d4', Delivered: '#10b981', Cancelled: '#e5152c',
}

export default function AdminOrders() {
  const { orders, setOrderStatus, toast, addLog } = useStore()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [view, setView] = useState<Order | null>(null)

  const list = useMemo(() => {
    let l = orders
    const s = q.toLowerCase()
    if (s) l = l.filter((o) => (o.id + o.email + o.address.name).toLowerCase().includes(s))
    if (status) l = l.filter((o) => o.status === status)
    return l
  }, [orders, q, status])

  const update = (o: Order, s: OrderStatus) => {
    setOrderStatus(o.id, s, s === 'Shipped' ? 'Handed to courier (Steadfast)' : undefined)
    addLog('order.status', `${o.id} → ${s}`)
    setView(null)
    toast(`${o.id} marked ${s}`)
  }

  return (
    <div className="space-y-6">
      <PageHead title="Order Management" sub={`${orders.length} orders · click a row to view & advance status`} />

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-52">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order ID, email, name…" className="field !pl-10" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="field !w-auto">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <TableWrap>
        <thead>
          <tr className="border-b border-line"><TH>Order</TH><TH>Customer</TH><TH>Items</TH><TH>Payment</TH><TH>Total</TH><TH>Status</TH><TH>Date</TH><TH></TH></tr>
        </thead>
        <tbody>
          {list.length === 0 && (
            <EmptyRow colSpan={8}>
              <EmptyState icon={ShoppingBag} compact title="No orders match"
                desc={q || status ? 'Adjust the search or status filter to see more orders.' : 'Orders placed at checkout will appear here.'} />
            </EmptyRow>
          )}
          {list.map((o) => (
            <tr key={o.id} className="cursor-pointer border-b border-line/50 hover:bg-panel/50" onClick={() => setView(o)}>
              <TD><span className="num-font text-white">{o.id}</span></TD>
              <TD>
                <div className="font-medium text-white">{o.address.name}</div>
                <div className="text-xs text-neutral-500">{o.email}</div>
              </TD>
              <TD>{o.items.reduce((s, i) => s + i.qty, 0)} pcs</TD>
              <TD className="text-xs">{o.payment}</TD>
              <TD className="num-font">{bdt(o.total)}</TD>
              <TD>
                <span className="chip" style={{ background: (COLOR[o.status] ?? '#666') + '22', color: COLOR[o.status] }}>{o.status}</span>
              </TD>
              <TD className="text-xs">{formatDate(o.createdAt)}</TD>
              <TD className="text-right"><Eye size={15} className="ml-auto text-neutral-500" /></TD>
            </tr>
          ))}
        </tbody>
      </TableWrap>

      {/* detail drawer */}
      {view && (
        <Drawer open onClose={() => setView(null)} title={`Order ${view.id}`} wide>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="num-font text-2xl text-zred">{view.id}</span>
              <span className="chip" style={{ background: (COLOR[view.status] ?? '#666') + '22', color: COLOR[view.status] }}>{view.status}</span>
            </div>
            <select
              value={view.status}
              onChange={(e) => update(view, e.target.value as OrderStatus)}
              className="field !w-auto !py-2"
            >
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="card p-4 text-sm text-neutral-300">
              <span className="font-cond text-xs font-semibold uppercase tracking-widest text-neutral-500">Customer</span>
              <p className="mt-2">{view.address.name}<br />{view.address.line1}, {view.address.area}<br />{view.address.city} {view.address.postcode}<br />{view.address.phone}</p>
            </div>
            <div className="card p-4 text-sm text-neutral-300">
              <span className="font-cond text-xs font-semibold uppercase tracking-widest text-neutral-500">Summary</span>
              <p className="mt-2">{view.email}<br />{view.payment}<br />{formatDateTime(view.createdAt)}</p>
            </div>
          </div>

          <div className="mt-5">
            <span className="font-cond text-xs font-semibold uppercase tracking-widest text-neutral-500">Items</span>
            <div className="mt-2 divide-y divide-line/60">
              {view.items.map((i, idx) => (
                <div key={idx} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span>
                    <b className="text-white">{i.name}</b>
                    <span className="block text-xs text-neutral-500">Size {i.size} · {i.version} ×{i.qty}{i.customName ? ` · “${i.customName} ${i.customNumber ?? ''}”` : ''}</span>
                  </span>
                  <span className="num-font">{bdt(i.unit * i.qty)}</span>
                </div>
              ))}
            </div>
            <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-400">Subtotal</dt><dd>{bdt(view.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-400">Shipping</dt><dd>{bdt(view.shipping)}</dd></div>
              {view.discount > 0 && <div className="flex justify-between text-emerald-400"><dt>Discount {view.coupon}</dt><dd>−{bdt(view.discount)}</dd></div>}
              <div className="flex justify-between pt-1 text-base"><dt className="font-semibold">Total</dt><dd className="num-font text-zred">{bdt(view.total)}</dd></div>
            </dl>
          </div>

          {/* timeline */}
          <div className="mt-5 border-t border-line pt-4">
            <span className="font-cond text-xs font-semibold uppercase tracking-widest text-neutral-500">Timeline</span>
            <ol className="mt-3 space-y-2">
              {view.timeline.map((t, i) => (
                <li key={i} className="flex items-center gap-3 text-sm">
                  <span className={cx('grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold', i === view.timeline.length - 1 ? 'bg-zred text-white' : 'bg-panel2 text-neutral-400')}>{i + 1}</span>
                  <b className="text-white">{t.status}</b>
                  <span className="text-xs text-neutral-500">{formatDateTime(t.ts)}</span>
                  {t.note && <span className="text-xs text-neutral-400">· {t.note}</span>}
                </li>
              ))}
            </ol>
          </div>
        </Drawer>
      )}
    </div>
  )
}
