import { useEffect, useMemo } from 'react'
import { Link, useParams, setPageTitle } from '../lib/router'
import { FileText, Printer, ArrowLeft } from 'lucide-react'
import { useStore } from '../lib/store'
import { bdt, formatDateTime } from '../lib/utils'
import { COLOR } from './admin/AdminOrders'

export default function Invoice() {
  const { orders, settings } = useStore()
  const params = useParams<{ id?: string }>()
  const id = params.id ?? ''
  const order = useMemo(() => orders.find((o) => o.id === id), [orders, id])

  /* Phase 1 — dynamic tab title with the invoice number. */
  useEffect(() => {
    if (order) setPageTitle(`Invoice ${order.invoiceNo ?? order.id} — ZERO TWO SHOP`)
  }, [order?.id, order?.invoiceNo])

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <FileText size={48} className="mx-auto text-zred/40" />
        <h1 className="h-display mt-6 text-3xl">Invoice not found</h1>
        <p className="mt-3 text-neutral-400">No order “{id}” exists in this browser’s demo data. Placed orders and manual admin orders are listed in Track Order and the admin console.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/track-order" className="btn btn-red">Track an order</Link>
          <Link to="/" className="btn btn-ghost">Back to storefront</Link>
        </div>
      </div>
    )
  }

  const invoiceNo = order.invoiceNo ?? 'ZT-INV-' + order.id.replace(/\D/g, '')

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-6 md:py-12">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link to="/track-order?id=" className="btn btn-dark !py-2.5"><ArrowLeft size={14} /> Back to tracking</Link>
        <button onClick={() => window.print()} className="btn btn-red !py-2.5"><Printer size={14} /> Print / save PDF</button>
      </div>

      {/* invoice sheet */}
      <div className="invoice-sheet card p-8 md:p-12">
        {/* header */}
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-8">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center bg-zred font-display text-xl">Z2</span>
            <div>
              <div className="font-display text-xl">{settings.storeName}</div>
              <div className="font-cond text-[10px] font-semibold uppercase tracking-[0.35em] text-zred">Jersey Store · Bangladesh</div>
              <div className="mt-2 text-xs leading-relaxed text-neutral-500">
                Gulshan-1, Dhaka 1212<br />{settings.supportPhone} · {settings.supportEmail}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="h-display text-3xl">INVOICE</div>
            <div className="num-font mt-1 text-sm text-zred">{invoiceNo}</div>
            <div className="mt-2 text-xs text-neutral-500">Order <span className="num-font text-neutral-300">{order.id}</span></div>
            <div className="text-xs text-neutral-500">{formatDateTime(order.createdAt)}</div>
            <span className="chip mt-2 inline-block" style={{ background: (COLOR[order.status] ?? '#666') + '22', color: COLOR[order.status] }}>{order.status}</span>
          </div>
        </div>

        {/* parties */}
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <span className="font-cond text-[10px] font-semibold uppercase tracking-[0.25em] text-neutral-500">Billed to</span>
            <p className="mt-2 text-sm leading-relaxed text-neutral-200">
              <b>{order.address.name}</b><br />
              {order.address.line1}, {order.address.area}<br />
              {order.address.city} {order.address.postcode}<br />
              {order.address.phone}
            </p>
          </div>
          <div className="sm:text-right">
            <span className="font-cond text-[10px] font-semibold uppercase tracking-[0.25em] text-neutral-500">Payment & shipping</span>
            <p className="mt-2 text-sm leading-relaxed text-neutral-200">
              <b>{order.payment}</b><br />
              {order.zone ? `${order.zone} · ` : ''}shipping {order.shipping === 0 ? 'FREE' : bdt(order.shipping)}<br />
              {order.email}
            </p>
          </div>
        </div>

        {/* items */}
        <table className="mt-8 w-full border-collapse text-sm">
          <thead>
            <tr className="border-y border-line">
              <th className="py-3 text-left font-cond text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">Item</th>
              <th className="py-3 text-center font-cond text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">Size</th>
              <th className="py-3 text-center font-cond text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">Qty</th>
              <th className="py-3 text-right font-cond text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">Unit</th>
              <th className="py-3 text-right font-cond text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((i, idx) => (
              <tr key={idx} className="border-b border-line/50">
                <td className="py-3">
                  <b className="text-neutral-100">{i.name}</b>
                  <span className="block text-xs text-neutral-500">{i.team}{i.customName ? ` · print “${i.customName} ${i.customNumber ?? ''}”` : ''}</span>
                </td>
                <td className="py-3 text-center text-neutral-300">{i.size}</td>
                <td className="py-3 text-center num-font text-neutral-300">{i.qty}</td>
                <td className="py-3 text-right num-font text-neutral-300">
                  {i.origUnit != null && i.origUnit !== i.unit ? (
                    <>
                      <s className="mr-1.5 text-neutral-500">{bdt(i.origUnit)}</s>{bdt(i.unit)}
                      <span className="chip ml-2 bg-white/10 align-middle text-[9px] font-normal text-neutral-400">manual</span>
                    </>
                  ) : bdt(i.unit)}
                </td>
                <td className="py-3 text-right num-font">{bdt(i.unit * i.qty)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-line">
              <td colSpan={4} className="py-2 text-right text-neutral-400">Subtotal</td>
              <td className="py-2 text-right num-font">{bdt(order.subtotal)}</td>
            </tr>
            {order.discount > 0 && (
              <tr>
                <td colSpan={4} className="py-2 text-right text-emerald-400">Discount {order.coupon ? `(${order.coupon})` : '(admin applied)'}</td>
                <td className="py-2 text-right num-font text-emerald-400">−{bdt(order.discount)}</td>
              </tr>
            )}
            <tr>
              <td colSpan={4} className="py-2 text-right text-neutral-400">Shipping{order.zone ? ` — ${order.zone}` : ''}</td>
              <td className="py-2 text-right num-font">{order.shipping === 0 ? 'FREE' : bdt(order.shipping)}</td>
            </tr>
            <tr className="border-t border-line">
              <td colSpan={4} className="py-3 text-right font-cond font-semibold uppercase tracking-wider">Total due</td>
              <td className="py-3 text-right num-font text-xl text-zred">{bdt(order.total)}</td>
            </tr>
          </tfoot>
        </table>

        <div className="mt-8 flex flex-wrap items-start justify-between gap-4 border-t border-line pt-6 text-xs text-neutral-500">
          <p className="max-w-md leading-relaxed">
            Thank you for shopping with ZeroTwo. Custom name &amp; number printing is applied before dispatch.
            Unprinted jerseys can be exchanged within 7 days with tags intact.
          </p>
          <div className="flex flex-col items-end gap-2">
            <span className="border border-line bg-panel px-3 py-1.5 font-cond text-[10px] font-semibold uppercase tracking-widest text-neutral-400">
              Demonstration only — not a tax invoice · no payment processed
            </span>
            <span className="num-font">{invoiceNo}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
