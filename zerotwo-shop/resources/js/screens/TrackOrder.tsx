import React, { useState } from 'react'
import { useSearchParams, Link } from '../lib/router'
import { PackageSearch, Package, Printer, Truck, Home, CircleCheck, CircleX, FileText } from 'lucide-react'
import { useStore } from '../lib/store'
import { bdt, cx, formatDateTime } from '../lib/utils'
import type { OrderStatus } from '../lib/types'

const FLOW: (OrderStatus | 'Placed')[] = ['Placed', 'Confirmed', 'Printing', 'Shipped', 'Delivered']

export default function TrackOrder() {
  const { orders, toast } = useStore()
  const [sp] = useSearchParams()
  const [id, setId] = useState(sp.get('id') ?? '')
  const [result, setResult] = useState(orders.find((o) => o.id === sp.get('id')) ?? null)
  const [tried, setTried] = useState(false)

  const search = (e: React.FormEvent) => {
    e.preventDefault()
    const found = orders.find((o) => o.id.toLowerCase() === id.trim().toLowerCase())
    setResult(found ?? null)
    setTried(true)
    if (!found) toast('No order found with that ID', 'warn')
  }

  const stageIndex = result ? FLOW.indexOf(result.status as any) : -1
  const cancelled = result?.status === 'Cancelled'

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-6 md:py-16">
      <div className="text-center">
        <span className="section-label justify-center">Order tracking</span>
        <h1 className="h-display mt-3 text-4xl md:text-5xl">Where's My <span className="text-zred">Kit?</span></h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-neutral-400">
          Enter your order ID (e.g. <button onClick={() => { setId('ZT-10298'); setResult(orders.find((o) => o.id === 'ZT-10298') ?? null); setTried(true) }} className="text-zred underline underline-offset-4">ZT-10298</button> from demo data) to follow your jersey from the print shop to your door.
        </p>
      </div>

      <form onSubmit={search} className="mx-auto mt-8 flex max-w-lg gap-2">
        <input value={id} onChange={(e) => setId(e.target.value.toUpperCase())} placeholder="ZT-10298" className="field flex-1 font-display tracking-widest" />
        <button className="btn btn-red !px-6"><PackageSearch size={17} /> Track</button>
      </form>

      {tried && !result && (
        <p className="mx-auto mt-5 max-w-lg border border-zred/40 bg-zred/10 p-4 text-center text-sm text-zred">
          No demo order matched “{id}”. Try ZT-10241, ZT-10298 or ZT-10312.
        </p>
      )}

      {result && (
        <div className="mt-12">
          <div className="card p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs uppercase tracking-widest text-neutral-500">Order</span>
                <div className="num-font text-3xl text-zred">{result.id}</div>
                <div className="mt-1 text-xs text-neutral-500">Placed {formatDateTime(result.createdAt)}</div>
              </div>
              <span className={cx('chip px-4 py-2 text-xs',
                result.status === 'Delivered' ? 'bg-emerald-500/15 text-emerald-400'
                : result.status === 'Cancelled' ? 'bg-zred/15 text-zred'
                : 'bg-white/10 text-white')}>
                {result.status}
              </span>
            </div>

            {/* timeline */}
            {cancelled ? (
              <div className="mt-8 flex items-center gap-3 border border-zred/40 bg-zred/10 p-4 text-sm text-zred"><CircleX size={18} /> This order was cancelled — contact support for assistance.</div>
            ) : (
              <div className="mt-10">
                <div className="relative">
                  <div className="absolute left-6 top-6 h-1 w-full -translate-y-1/2 bg-panel2" />
                  <div className="absolute left-6 top-6 h-1 -translate-y-1/2 bg-zred transition-all duration-700" style={{ width: `${(stageIndex / (FLOW.length - 1)) * 100}%` }} />
                  <div className="relative grid grid-cols-5">
                    {FLOW.map((s, i) => {
                      const done = i <= stageIndex
                      return (
                        <div key={s} className="flex flex-col items-center gap-3">
                          <span className={cx('z-10 grid h-12 w-12 place-items-center rounded-full border-2 transition-all',
                            done ? 'border-zred bg-zred text-white shadow-[0_0_20px_rgba(229,21,44,0.4)]' : 'border-line bg-charcoal text-neutral-500')}>
                            {s === 'Placed' ? <Package size={18} /> : s === 'Confirmed' ? <CircleCheck size={18} /> : s === 'Printing' ? <Printer size={18} /> : s === 'Shipped' ? <Truck size={18} /> : <Home size={18} />}
                          </span>
                          <span className={cx('text-center font-cond text-[11px] font-semibold uppercase tracking-widest', done ? 'text-white' : 'text-neutral-600')}>{s}</span>
                          {done && i > 0 && (
                            <span className="text-[10px] text-neutral-500">{formatDateTime(result.timeline.find((t) => t.status === s)?.ts ?? result.createdAt)}</span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
                {result.timeline.some((t) => t.note) && (
                  <div className="mt-8 border border-line bg-panel p-4 text-sm text-neutral-400">
                    <span className="font-cond text-xs font-semibold uppercase tracking-widest text-zred">Latest updates</span>
                    <ul className="mt-2 space-y-1.5">
                      {result.timeline.filter((t) => t.note).map((t, i) => (
                        <li key={i} className="flex gap-2"><span className="text-zred">·</span> <span><b className="text-white">{t.status}:</b> {t.note} <span className="text-neutral-600">({formatDateTime(t.ts)})</span></span></li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* items */}
          <div className="card mt-4 p-6">
            <span className="font-cond text-sm font-semibold uppercase tracking-widest text-neutral-300">Items in this order</span>
            <div className="mt-4 space-y-3">
              {result.items.map((i, idx) => (
                <div key={idx} className="flex flex-wrap items-center justify-between gap-2 border-b border-line/50 pb-3 text-sm last:border-0 last:pb-0">
                  <span>
                    <span className="font-cond font-semibold uppercase tracking-wide">{i.name}</span>
                    <span className="block text-xs text-neutral-500">
                      Size {i.size} · {i.version} · ×{i.qty}
                      {i.customName ? ` · printed “${i.customName} ${i.customNumber ?? ''}”` : ''}
                    </span>
                  </span>
                  <span className="num-font">{bdt(i.unit * i.qty)}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap justify-between gap-4 text-sm">
              <span className="text-neutral-400">Deliver to: {result.address.line1}, {result.address.area}, {result.address.city}</span>
              <span className="num-font text-lg text-zred">Total {bdt(result.total)}</span>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={`/invoice/${result.id}`} target="_blank" rel="noreferrer" className="btn btn-red"><FileText size={15} /> View invoice</a>
              <Link to="/shop" className="btn btn-dark">Buy again</Link>
              <Link to="/contact" className="btn btn-ghost">Need help?</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
