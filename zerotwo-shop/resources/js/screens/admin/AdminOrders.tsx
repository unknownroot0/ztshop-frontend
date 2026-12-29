import {  useEffect, useMemo, useState  } from 'react'
import { Search, Eye, ShoppingBag, Plus, Trash2, FileText, Pencil } from 'lucide-react'
import { useStore } from '../../lib/store'
import { useLocation } from '../../lib/router'
import { bdt, formatDate, formatDateTime, cx, unitPrice } from '../../lib/utils'
import { ORDER_FLOW } from '../../lib/types'
import { PageHead, TH, TD, TableWrap, Drawer, Modal, Field, ConfirmDialog, EmptyState, EmptyRow } from './ui'
import type { Order, OrderStatus, OrderItem, Size, Version, LogChange } from '../../lib/types'

const STATUSES: OrderStatus[] = ['Pending', 'Confirmed', 'Printing', 'Shipped', 'Delivered', 'Cancelled']
export const COLOR: Record<string, string> = {
  Pending: '#f59e0b', Confirmed: '#3b82f6', Printing: '#a855f7', Shipped: '#06b6d4', Delivered: '#10b981', Cancelled: '#e5152c',
}

interface DraftItem extends OrderItem { }

export default function AdminOrders() {
  const {
    orders, setOrderStatus, editOrder, placeOrder, toast, addLog,
    products, users, settings,
  } = useStore()
  const [q, setQ] = useState('')
  /* Phase 3 quick-jump palette: /admin/orders?q=<order id> pre-fills the filter,
     including when the palette navigates while this screen is already open. */
  const loc = useLocation()
  useEffect(() => {
    const pq = new URLSearchParams(loc.search).get('q')
    if (pq !== null) setQ(pq)
  }, [loc.search])
  const [status, setStatus] = useState('')
  const [view, setView] = useState<Order | null>(null)
  const [confirmingCreate, setConfirmingCreate] = useState(false)

  /* ---------- manual order creator (Phase 3) ---------- */
  const [createOpen, setCreateOpen] = useState(false)
  const [draft, setDraft] = useState(() => newDraft())

  function newDraft() {
    return {
      email: '',
      userId: '',
      items: [] as DraftItem[],
      payment: 'Cash on Delivery',
      zone: 'Inside Dhaka',
      discountRaw: '0',
      discountMode: 'amount' as 'amount' | 'percent',
      address: { name: '', phone: '', line1: '', area: '', city: 'Dhaka', postcode: '1212' },
    }
  }

  const draftSubtotal = draft.items.reduce((s, i) => s + i.unit * i.qty, 0)
  const draftShipping = draftSubtotal >= settings.freeShipOver ? 0 : (draft.zone === 'Inside Dhaka' ? settings.shipDhaka : settings.shipOutside)
  /* § admin pricing — order-level discount, entered as ৳ amount or % of subtotal */
  const draftDiscount = (() => {
    const n = Number(draft.discountRaw) || 0
    const amt = draft.discountMode === 'percent' ? (draftSubtotal * Math.min(100, Math.max(0, n))) / 100 : n
    return Math.max(0, Math.min(draftSubtotal, Math.round(amt)))
  })()
  const draftTotal = Math.max(0, draftSubtotal - draftDiscount) + draftShipping

  const addDraftItem = (productId: string) => {
    const p = products.find((x) => x.id === productId)
    if (!p) return
    if (draft.items.some((i) => i.productId === productId)) { toast('Product already in the draft order', 'warn'); return }
    const size: Size = p.isJersey ? (p.sizes[0] ?? 'M') : 'OS'
    const version: Version = 'fan'
    /* Phase 5: single pricing helper — surcharges + product discount stay consistent with the storefront */
    const unit = unitPrice(p, size, version, settings)
    setDraft((d) => ({ ...d, items: [...d.items, { productId: p.id, name: p.name, team: p.team, size, version, qty: 1, unit }] }))
  }

  const createOrder = () => {
    if (!draft.email.trim() || !draft.address.name.trim() || draft.items.length === 0) {
      toast('Customer email, name and at least one item are required', 'warn'); return
    }
    const o = placeOrder({
      userId: draft.userId || undefined,
      email: draft.email,
      items: draft.items,
      subtotal: draftSubtotal,
      discount: draftDiscount,
      shipping: draftShipping,
      total: draftTotal,
      address: { ...draft.address },
      payment: draft.payment,
      status: 'Confirmed' as const,
      zone: draft.zone,
    })
    setOrderStatus(o.id, 'Confirmed', `Manual order created by admin — ${draft.items.length} item(s)${draftDiscount > 0 ? `, discount ${bdt(draftDiscount)}` : ''}`)
    addLog('order.create', `Manual order ${o.id} for ${draft.email} (${draft.items.length} items, ${bdt(draftTotal)}${draftDiscount > 0 ? `, discount ${bdt(draftDiscount)}` : ''})`, {
      target: o.id,
      severity: 'success',
      meta: { customer: draft.email, items: draft.items.length, total: draftTotal, ...(draftDiscount > 0 ? { discount: draftDiscount } : {}) },
    })
    toast(`Order ${o.id} created`)
    setCreateOpen(false)
    setDraft(newDraft())
    setConfirmingCreate(false)
  }

  /* ---------- order editor (Phase 3) ---------- */
  const [editing, setEditing] = useState<Order | null>(null)
  const [editDraft, setEditDraft] = useState<{ items: OrderItem[]; address: Order['address']; payment: string; note: string; discountRaw: string; discountMode: 'amount' | 'percent' } | null>(null)

  const openEditor = (o: Order) => {
    setEditing(o)
    setEditDraft({ items: JSON.parse(JSON.stringify(o.items)), address: { ...o.address }, payment: o.payment, note: '', discountRaw: o.discount > 0 ? String(o.discount) : '0', discountMode: 'amount' })
  }

  const editSubtotal = editDraft?.items.reduce((s, i) => s + i.unit * i.qty, 0) ?? 0

  /* § admin pricing — clamp the discount to [0, subtotal]; % mode converts from the typed rate */
  const editDiscount = (() => {
    if (!editDraft) return 0
    const n = Number(editDraft.discountRaw) || 0
    const amt = editDraft.discountMode === 'percent' ? (editSubtotal * Math.min(100, Math.max(0, n))) / 100 : n
    return Math.max(0, Math.min(editSubtotal, Math.round(amt)))
  })()

  const saveEdit = () => {
    if (!editing || !editDraft) return
    if (editDraft.items.length === 0) { toast('An order needs at least one item', 'warn'); return }
    /* audit trail: list every manual price override and the discount change on the timeline */
    const overridden = editDraft.items.filter((x) => x.origUnit != null && x.origUnit !== x.unit)
    const notes: string[] = []
    if (editDraft.note.trim()) notes.push(editDraft.note.trim())
    if (overridden.length) notes.push(`manual price: ${overridden.map((x) => `${x.name} ${bdt(x.origUnit!)}→${bdt(x.unit)}`).join(', ')}`)
    if (editDiscount !== editing.discount) notes.push(`discount ${bdt(editing.discount)} → ${bdt(editDiscount)}`)
    const diff = editSubtotal !== editing.subtotal
    editOrder(editing.id, {
      items: editDraft.items,
      subtotal: editSubtotal,
      discount: editDiscount,
      shipping: editDraft.items.length ? editing.shipping : 0,
      total: Math.max(0, editSubtotal - editDiscount) + (editDraft.items.length ? editing.shipping : 0),
      address: editDraft.address,
      payment: editDraft.payment,
    }, `Order edited by admin${notes.length ? `: ${notes.join(' · ')}` : ''}${diff ? ` — subtotal now ${bdt(editSubtotal)}` : ''}`)
    const changes: LogChange[] = overridden.map((x) => ({ field: x.name, from: x.origUnit ?? null, to: x.unit }))
    if (editDiscount !== editing.discount) changes.push({ field: 'Discount (৳)', from: editing.discount, to: editDiscount })
    if (editSubtotal !== editing.subtotal) changes.push({ field: 'Subtotal (৳)', from: editing.subtotal, to: editSubtotal })
    if (editDraft.payment !== editing.payment) changes.push({ field: 'Payment method', from: editing.payment, to: editDraft.payment })
    addLog('order.edit', `${editing.id} edited (subtotal ${bdt(editSubtotal)}${editDiscount > 0 ? `, discount ${bdt(editDiscount)}` : ''})`, {
      target: editing.id,
      severity: overridden.length ? 'warning' : 'info',
      changes,
      meta: { items: editDraft.items.length, subtotal: editSubtotal, discount: editDiscount, total: Math.max(0, editSubtotal - editDiscount) + (editDraft.items.length ? editing.shipping : 0) },
    })
    toast(`Order ${editing.id} updated`)
    setEditing(null)
    setEditDraft(null)
    setView(null)
  }

  const list = useMemo(() => {
    let l = orders
    const s = q.toLowerCase()
    if (s) l = l.filter((o) => (o.id + o.email + o.address.name).toLowerCase().includes(s))
    if (status) l = l.filter((o) => o.status === status)
    return l
  }, [orders, q, status])

  const update = (o: Order, s: OrderStatus) => {
    setOrderStatus(o.id, s, s === 'Shipped' ? 'Handed to courier (Steadfast)' : undefined)
    addLog('order.status', `${o.id} → ${s}`, {
      target: o.id,
      severity: s === 'Cancelled' ? 'warning' : 'info',
      changes: [{ field: 'Status', from: o.status, to: s }],
    })
    setView(null)
    toast(`${o.id} marked ${s}`)
  }

  const nextStatuses = (s: OrderStatus) => ORDER_FLOW[s] ?? []

  return (
    <div className="space-y-6">
      <PageHead
        title="Order Management"
        sub={`${orders.length} orders · create manual orders, edit items, set manual prices & discounts, advance status`}
        action={
          <div className="flex gap-2">
            <button onClick={() => setCreateOpen(true)} className="btn btn-red !py-2.5"><Plus size={14} /> New order</button>
          </div>
        }
      />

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

      <TableWrap sticky>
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
              <TD>
                <span className="num-font text-white">{o.id}</span>
                {o.manual && <span className="chip ml-2 bg-white/10 text-[9px] text-neutral-400">manual</span>}
              </TD>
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
            <div className="flex items-center gap-2">
              {/* § Phase 3 — status flow select offers only valid transitions */}
              {nextStatuses(view.status).length > 0 && (
                <select
                  value=""
                  onChange={(e) => { if (e.target.value) update(view, e.target.value as OrderStatus) }}
                  className="field !w-auto !py-2"
                  aria-label="Advance status"
                >
                  <option value="">Advance status…</option>
                  {nextStatuses(view.status).map((s) => <option key={s}>{s}</option>)}
                </select>
              )}
              <button onClick={() => openEditor(view)} className="btn btn-dark !py-2"><Pencil size={13} /> Edit order</button>
              <a href={`/invoice/${view.id}`} className="btn btn-dark !py-2" target="_blank" rel="noreferrer"><FileText size={13} /> Invoice</a>
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="card p-4 text-sm text-neutral-300">
              <span className="font-cond text-xs font-semibold uppercase tracking-widest text-neutral-500">Customer</span>
              <p className="mt-2">{view.address.name}<br />{view.address.line1}, {view.address.area}<br />{view.address.city} {view.address.postcode}<br />{view.address.phone}</p>
            </div>
            <div className="card p-4 text-sm text-neutral-300">
              <span className="font-cond text-xs font-semibold uppercase tracking-widest text-neutral-500">Summary</span>
              <p className="mt-2">{view.email}<br />{view.payment}{view.zone ? ` · ${view.zone}` : ''}<br />{formatDateTime(view.createdAt)}</p>
              {view.notes && <p className="mt-2 border-t border-line pt-2 text-xs text-neutral-400">Note: {view.notes}</p>}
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
                  <span className="num-font">
                    {i.origUnit != null && i.origUnit !== i.unit && <s className="mr-1.5 text-xs text-neutral-500">{bdt(i.origUnit * i.qty)}</s>}
                    {bdt(i.unit * i.qty)}
                  </span>
                </div>
              ))}
            </div>
            <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-400">Subtotal</dt><dd>{bdt(view.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-400">Shipping</dt><dd>{bdt(view.shipping)}</dd></div>
              {view.discount > 0 && <div className="flex justify-between text-emerald-400"><dt>Discount {view.coupon ? `(${view.coupon})` : '(admin applied)'}</dt><dd>−{bdt(view.discount)}</dd></div>}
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

      {/* manual order creator */}
      {createOpen && (
        <Modal open onClose={() => setCreateOpen(false)} title="Create manual order" wide>
          <div className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Customer" hint="registered customers fill the email automatically">
                <select
                  value={draft.userId}
                  onChange={(e) => {
                    const u = users.find((x) => x.id === e.target.value)
                    setDraft((d) => ({
                      ...d,
                      userId: e.target.value,
                      email: u?.email ?? d.email,
                      address: u ? {
                        name: u.name, phone: u.phone,
                        line1: u.addresses.find((a) => a.isDefault)?.line1 ?? '', area: u.addresses.find((a) => a.isDefault)?.area ?? '',
                        city: u.addresses.find((a) => a.isDefault)?.city ?? 'Dhaka', postcode: u.addresses.find((a) => a.isDefault)?.postcode ?? '1212',
                      } : d.address,
                    }))
                  }}
                  className="field"
                >
                  <option value="">Guest / walk-in</option>
                  {users.filter((u) => u.role !== 'admin').map((u) => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                </select>
              </Field>
              <Field label="Email" required>
                <input value={draft.email} onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))} className="field" placeholder="customer@example.com" />
              </Field>
              <Field label="Name"><input value={draft.address.name} onChange={(e) => setDraft((d) => ({ ...d, address: { ...d.address, name: e.target.value } }))} className="field" /></Field>
              <Field label="Phone"><input value={draft.address.phone} onChange={(e) => setDraft((d) => ({ ...d, address: { ...d.address, phone: e.target.value } }))} className="field" /></Field>
              <Field label="Street"><input value={draft.address.line1} onChange={(e) => setDraft((d) => ({ ...d, address: { ...d.address, line1: e.target.value } }))} className="field" /></Field>
              <Field label="Area"><input value={draft.address.area} onChange={(e) => setDraft((d) => ({ ...d, address: { ...d.address, area: e.target.value } }))} className="field" /></Field>
            </div>

            <Field label="Add product" hint="sizes, versions and quantity can be adjusted in the list below">
              <select value="" onChange={(e) => { if (e.target.value) { addDraftItem(e.target.value); setDraft((d) => ({ ...d })) } }} className="field">
                <option value="">Choose a product…</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} — {bdt(p.basePrice)}</option>)}
              </select>
            </Field>

            {draft.items.length === 0 ? (
              <div className="card p-0"><EmptyState icon={ShoppingBag} compact title="No items yet" desc="Add the products the customer ordered." /></div>
            ) : (
              <TableWrap>
                <thead>
                  <tr className="border-b border-line"><TH>Item</TH><TH>Size</TH><TH>Version</TH><TH>Qty</TH><TH>Unit</TH><TH>Total</TH><TH></TH></tr>
                </thead>
                <tbody>
                  {draft.items.map((i, idx) => (
                    <tr key={idx} className="border-b border-line/50">
                      <TD className="font-cond text-xs font-semibold uppercase tracking-wide text-white">{i.name}</TD>
                      <TD>
                        <select
                          value={i.size}
                          onChange={(e) => {
                            const size = e.target.value as Size
                            setDraft((d) => ({ ...d, items: d.items.map((x, j) => {
                              if (j !== idx) return x
                              const p = products.find((pp) => pp.id === x.productId)
                              const unit = p ? unitPrice(p, size, x.version, settings) : x.unit
                              return { ...x, size, unit, origUnit: undefined }
                            }) }))
                          }}
                          className="field !w-20 !py-1.5 text-xs"
                        >
                          {(products.find((p) => p.id === i.productId)?.sizes ?? ['OS'] as Size[]).map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </TD>
                      <TD>
                        <select
                          value={i.version}
                          onChange={(e) => setDraft((d) => ({ ...d, items: d.items.map((x, j) => {
                            if (j !== idx) return x
                            const version = e.target.value as Version
                            const p = products.find((pp) => pp.id === x.productId)
                            const unit = p ? unitPrice(p, x.size, version, settings) : x.unit
                            return { ...x, version, unit, origUnit: undefined }
                          }) }))}
                          className="field !w-24 !py-1.5 text-xs"
                        >
                          <option value="fan">Fan</option>
                          <option value="player">Player</option>
                        </select>
                      </TD>
                      <TD>
                        <input
                          type="number" min={1} value={i.qty}
                          onChange={(e) => setDraft((d) => ({ ...d, items: d.items.map((x, j) => (j === idx ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x)) }))}
                          className="field !w-16 !py-1.5 text-center num-font text-xs"
                        />
                      </TD>
                      <TD>
                        <input
                          type="number" min={0} value={i.unit} aria-label="Unit price"
                          onChange={(e) => setDraft((d) => ({ ...d, items: d.items.map((x, j) => (j === idx ? { ...x, unit: Math.max(0, Math.round(Number(e.target.value) || 0)), origUnit: x.origUnit ?? x.unit } : x)) }))}
                          className="field !w-24 !py-1.5 text-center num-font text-xs"
                        />
                        {i.origUnit != null && i.origUnit !== i.unit && <span className="mt-0.5 block text-center text-[10px] text-neutral-500 line-through num-font">{bdt(i.origUnit)}</span>}
                      </TD>
                      <TD className="num-font">{bdt(i.unit * i.qty)}</TD>
                      <TD className="text-right"><button onClick={() => setDraft((d) => ({ ...d, items: d.items.filter((_, j) => j !== idx) }))} className="text-neutral-500 hover:text-zred" aria-label="Remove item"><Trash2 size={14} /></button></TD>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Payment method">
                <select value={draft.payment} onChange={(e) => setDraft((d) => ({ ...d, payment: e.target.value }))} className="field">
                  <option>Cash on Delivery</option>
                  <option>bKash</option>
                  <option>Nagad</option>
                  <option>Card (Demo)</option>
                </select>
              </Field>
              <Field label="Shipping zone">
                <select value={draft.zone} onChange={(e) => setDraft((d) => ({ ...d, zone: e.target.value }))} className="field">
                  <option>Inside Dhaka</option>
                  <option>Outside Dhaka</option>
                </select>
              </Field>
              <div className="card flex flex-col justify-center p-4 text-sm">
                <div className="flex justify-between"><span className="text-neutral-400">Subtotal</span><span className="num-font">{bdt(draftSubtotal)}</span></div>
                {draftDiscount > 0 && <div className="flex justify-between text-emerald-400"><span>Discount</span><span className="num-font">−{bdt(draftDiscount)}</span></div>}
                <div className="flex justify-between"><span className="text-neutral-400">Shipping</span><span className="num-font">{draftShipping === 0 ? 'FREE' : bdt(draftShipping)}</span></div>
                <div className="flex justify-between border-t border-line pt-1.5 font-semibold"><span>Total</span><span className="num-font text-zred">{bdt(draftTotal)}</span></div>
              </div>
            </div>

            <Field label="Discount" hint="admin-applied — entered as ৳ amount or % of subtotal, shown on the invoice">
              <div className="flex gap-2">
                <input
                  type="number" min={0} max={draft.discountMode === 'percent' ? 100 : undefined} value={draft.discountRaw} aria-label="Discount"
                  onChange={(e) => setDraft((d) => ({ ...d, discountRaw: e.target.value }))}
                  className="field num-font"
                />
                <div className="flex overflow-hidden rounded-md border border-line">
                  <button type="button" onClick={() => setDraft((d) => ({ ...d, discountMode: 'amount' }))} className={cx('px-3 text-xs', draft.discountMode === 'amount' ? 'bg-zred text-white' : 'bg-panel text-neutral-400')}>৳</button>
                  <button type="button" onClick={() => setDraft((d) => ({ ...d, discountMode: 'percent' }))} className={cx('px-3 text-xs', draft.discountMode === 'percent' ? 'bg-zred text-white' : 'bg-panel text-neutral-400')}>%</button>
                </div>
              </div>
            </Field>

            <div className="flex gap-3">
              <button onClick={() => setConfirmingCreate(true)} className="btn btn-red">Create order · {bdt(draftTotal)}</button>
              <button onClick={() => setCreateOpen(false)} className="btn btn-ghost">Cancel</button>
            </div>
            <p className="text-xs text-neutral-500">Manual orders start as <b className="text-neutral-300">Confirmed</b> with a timeline note naming the admin who created them.</p>
          </div>
        </Modal>
      )}

      {/* order editor */}
      {editing && editDraft && (
        <Modal open onClose={() => { setEditing(null); setEditDraft(null) }} title={`Edit order ${editing.id}`} wide>
          <div className="grid gap-5">
            <TableWrap>
              <thead>
                <tr className="border-b border-line"><TH>Item</TH><TH>Qty</TH><TH>Unit</TH><TH>Total</TH><TH></TH></tr>
              </thead>
              <tbody>
                {editDraft.items.map((i, idx) => (
                  <tr key={idx} className="border-b border-line/50">
                    <TD className="font-cond text-xs font-semibold uppercase tracking-wide text-white">{i.name}<span className="block text-[10px] font-normal text-neutral-500">Size {i.size} · {i.version}</span></TD>
                    <TD>
                      <input
                        type="number" min={1} value={i.qty}
                        onChange={(e) => setEditDraft((d) => d ? { ...d, items: d.items.map((x, j) => (j === idx ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x)) } : d)}
                        className="field !w-16 !py-1.5 text-center num-font text-xs"
                      />
                    </TD>
                    <TD>
                      <input
                        type="number" min={0} value={i.unit} aria-label="Unit price"
                        onChange={(e) => setEditDraft((d) => d ? { ...d, items: d.items.map((x, j) => (j === idx ? { ...x, unit: Math.max(0, Math.round(Number(e.target.value) || 0)), origUnit: x.origUnit ?? x.unit } : x)) } : d)}
                        className="field !w-24 !py-1.5 text-center num-font text-xs"
                      />
                      {i.origUnit != null && i.origUnit !== i.unit && <span className="mt-0.5 block text-center text-[10px] text-neutral-500 line-through num-font">{bdt(i.origUnit)}</span>}
                    </TD>
                    <TD className="num-font">{bdt(i.unit * i.qty)}</TD>
                    <TD className="text-right"><button onClick={() => setEditDraft((d) => d ? { ...d, items: d.items.filter((_, j) => j !== idx) } : d)} className="text-neutral-500 hover:text-zred" aria-label="Remove item"><Trash2 size={14} /></button></TD>
                  </tr>
                ))}
              </tbody>
            </TableWrap>

            <Field label="Add product" hint="appends a new line to the order">
              <select value="" onChange={(e) => {
                const p = products.find((x) => x.id === e.target.value)
                if (!p || !editDraft) return
                const size: Size = p.isJersey ? (p.sizes[0] ?? 'M') : 'OS'
                const unit = unitPrice(p, size, 'fan', settings)
                setEditDraft({ ...editDraft, items: [...editDraft.items, { productId: p.id, name: p.name, team: p.team, size, version: 'fan', qty: 1, unit }] })
              }} className="field">
                <option value="">Choose a product…</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} — {bdt(p.basePrice)}</option>)}
              </select>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Street"><input value={editDraft.address.line1} onChange={(e) => setEditDraft({ ...editDraft, address: { ...editDraft.address, line1: e.target.value } })} className="field" /></Field>
              <Field label="Area"><input value={editDraft.address.area} onChange={(e) => setEditDraft({ ...editDraft, address: { ...editDraft.address, area: e.target.value } })} className="field" /></Field>
              <Field label="Payment">
                <select value={editDraft.payment} onChange={(e) => setEditDraft({ ...editDraft, payment: e.target.value })} className="field">
                  <option>Cash on Delivery</option>
                  <option>bKash</option>
                  <option>Nagad</option>
                  <option>Card (Demo)</option>
                </select>
              </Field>
              <Field label="Editor note" hint="written into the order timeline">
                <input value={editDraft.note} onChange={(e) => setEditDraft({ ...editDraft, note: e.target.value })} className="field" placeholder="Customer called — size swap" />
              </Field>
              <Field label="Discount" hint="admin-applied — recorded in the timeline and printed on the invoice">
                <div className="flex gap-2">
                  <input
                    type="number" min={0} max={editDraft.discountMode === 'percent' ? 100 : undefined} value={editDraft.discountRaw} aria-label="Discount"
                    onChange={(e) => setEditDraft({ ...editDraft, discountRaw: e.target.value })}
                    className="field num-font"
                  />
                  <div className="flex overflow-hidden rounded-md border border-line">
                    <button type="button" onClick={() => setEditDraft({ ...editDraft, discountMode: 'amount' })} className={cx('px-3 text-xs', editDraft.discountMode === 'amount' ? 'bg-zred text-white' : 'bg-panel text-neutral-400')}>৳</button>
                    <button type="button" onClick={() => setEditDraft({ ...editDraft, discountMode: 'percent' })} className={cx('px-3 text-xs', editDraft.discountMode === 'percent' ? 'bg-zred text-white' : 'bg-panel text-neutral-400')}>%</button>
                  </div>
                </div>
              </Field>
            </div>

            <div className="card p-4 text-sm">
              <div className="flex justify-between"><span className="text-neutral-400">New subtotal <b className="ml-1 num-font text-white">{bdt(editSubtotal)}</b> <span className="text-xs">(was {bdt(editing.subtotal)})</span></span></div>
              {editDiscount > 0 && <div className="mt-1 flex justify-between text-emerald-400"><span>Discount</span><span className="num-font">−{bdt(editDiscount)}</span></div>}
              <div className="mt-1.5 flex justify-between border-t border-line pt-2"><span className="font-semibold">Total</span><span className="num-font text-lg text-zred">{bdt(Math.max(0, editSubtotal - editDiscount) + editing.shipping)}</span></div>
            </div>

            <div className="flex gap-3">
              <button onClick={saveEdit} className="btn btn-red">Save changes</button>
              <button onClick={() => { setEditing(null); setEditDraft(null) }} className="btn btn-ghost">Cancel</button>
            </div>
            <p className="text-xs text-neutral-500">Edits append a timeline entry — the original placement is never erased (audit trail).</p>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={confirmingCreate}
        onClose={() => setConfirmingCreate(false)}
        onConfirm={createOrder}
        title="Create this order?"
        message={`A ${bdt(draftTotal)} order for ${draft.email || 'the customer'} will be created as Confirmed and stock will be decremented.`}
        confirmLabel="Create order"
      />
    </div>
  )
}
