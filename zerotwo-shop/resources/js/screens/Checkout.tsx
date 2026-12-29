import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from '../lib/router'
import { CheckCircle2, CreditCard, Truck, ChevronLeft, ShieldAlert, FileText } from 'lucide-react'
import { useStore } from '../lib/store'
import { bdt, cx, lineTotal } from '../lib/utils'
import { validateCart, type CartContext } from '../lib/cartRules'
import ProductVisual from '../components/ProductVisual'
import type { Order } from '../lib/types'

const STEPS = ['Information', 'Shipping', 'Payment', 'Done']

export default function Checkout() {
  const {
    cart, products, settings, cartSubtotal, placeOrder, validateCoupon, applyCouponUse, toast, session, clearCart,
    appliedCoupon, applyCouponToCart, removeCoupon,
    limits, productLimits, customerLimits, orders, shipZones,
  } = useStore()
  const [sp] = useSearchParams()
  const nav = useNavigate()

  const [step, setStep] = useState(0)
  /* Phase 1 — the coupon comes from the store (survives navigation); a ?coupon=
     URL param still works as a deep link. On mount: a URL param is applied (and
     validated), otherwise the persisted coupon is re-validated — it may no
     longer meet its minimum order after cart changes. */
  const coupon = appliedCoupon
  useEffect(() => {
    const c = sp.get('coupon')
    if (c) {
      const r = applyCouponToCart(c, cartSubtotal)
      if (!r.ok) toast(r.error ?? 'Invalid code', 'warn')
    } else if (appliedCoupon) {
      const r = validateCoupon(appliedCoupon.code, cartSubtotal)
      if (!r.ok) {
        removeCoupon()
        toast(`${appliedCoupon.code} removed — ${r.error ?? 'no longer valid'}`, 'warn')
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [form, setForm] = useState({
    name: session?.name ?? '',
    email: session?.email ?? '',
    phone: session?.phone ?? '',
    line1: session?.addresses.find((a) => a.isDefault)?.line1 ?? '',
    area: session?.addresses.find((a) => a.isDefault)?.area ?? '',
    city: session?.addresses.find((a) => a.isDefault)?.city ?? 'Dhaka',
    postcode: session?.addresses.find((a) => a.isDefault)?.postcode ?? '1212',
    zone: shipZones.find((z) => z.active)?.id ?? '',
    payment: 'cod',
    bkashNumber: '',
    cardNumber: '',
    notes: '',
  })
  const [order, setOrder] = useState<Order | null>(null)

  /* §25.4 — full cart validation before checkout (re-checked on every change) */
  const ctx: CartContext = { limits, productLimits, customerLimits, products, settings, session, orders, cart }
  const validation = useMemo(() => validateCart(ctx), [cart, limits, productLimits, customerLimits, session, orders, products, settings])

  const activeZones = shipZones.filter((z) => z.active)
  const zone = activeZones.find((z) => z.id === form.zone) ?? activeZones[0]

  const discount = useMemo(() => !coupon ? 0 : coupon.kind === 'percent' ? Math.round(cartSubtotal * coupon.value / 100) : coupon.kind === 'fixed' ? coupon.value : 0, [coupon, cartSubtotal])
  const shipping = coupon?.kind === 'shipping' ? 0 : (zone?.fee ?? 0)
  const total = Math.max(0, cartSubtotal - discount) + shipping
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  /* keep the zone valid when admin edits zones or on first load */
  useEffect(() => {
    if (!zone && form.zone !== activeZones[0]?.id) set({ zone: activeZones[0]?.id ?? '' })
  }, [activeZones.length])

  const validateStep0 = () => {
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.line1.trim() || !form.area.trim()) {
      toast('Please fill in name, email, phone and address', 'warn')
      return false
    }
    return true
  }

  const confirmOrder = () => {
    /* §25.4 — server-side-style re-validation right before order placement */
    const re = validateCart({ limits, productLimits, customerLimits, products, settings, session, orders, cart })
    if (!re.ok) { toast(re.violations[0].message, 'warn'); return }
    if (form.payment === 'bkash' && form.bkashNumber.length < 11) { toast('Enter a valid bKash number', 'warn'); return }
    if (form.payment === 'card' && form.cardNumber.replace(/\s/g, '').length < 12) { toast('Enter a demo card number', 'warn'); return }
    const o = placeOrder({
      userId: session?.id,
      email: form.email,
      items: cart.map((c) => {
        const p = products.find((x) => x.id === c.productId)!
        return {
          productId: p.id, name: p.name, team: p.team, size: c.size, version: c.version, qty: c.qty,
          /* Phase 5: unit must match the cart line exactly — size surcharge,
             version upcharge, product discount AND print fees (lineTotal/qty). */
          unit: lineTotal(p, c.size, c.version, 1, c.customName, c.customNumber, settings),
          customName: c.customName, customNumber: c.customNumber,
        }
      }),
      subtotal: cartSubtotal,
      discount,
      shipping,
      total,
      coupon: coupon?.code,
      address: { name: form.name, phone: form.phone, line1: form.line1, area: form.area, city: form.city, postcode: form.postcode },
      payment: form.payment === 'cod' ? 'Cash on Delivery' : form.payment === 'bkash' ? 'bKash' : form.payment === 'nagad' ? 'Nagad' : 'Card (Demo)',
      status: 'Pending' as const,
      notes: form.notes || undefined,
      zone: zone?.zone,
    })
    applyCouponUse(coupon?.code ?? '')
    /* Phase 5: the cart must empty once the order is placed — the confirmation
       panel renders from the order snapshot, so clearing here is safe and
       prevents accidental duplicate checkouts from a stale cart. */
    clearCart()
    /* Phase 1 — one coupon per order: drop it once the order is placed. */
    removeCoupon()
    setOrder(o)
    setStep(3)
  }

  /* ---------- success ---------- */
  if (step === 3 && order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 md:py-24">
        <div className="card p-8 text-center md:p-12">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-400"><CheckCircle2 size={34} /></span>
          <h1 className="h-display mt-6 text-4xl">Order <span className="text-zred">Confirmed</span></h1>
          <p className="mt-3 text-neutral-400">Thank you, {order.address.name.split(' ')[0]}. Your demo order has been placed.</p>
          <div className="mt-6 border border-dashed border-zred/50 bg-zred/5 p-4">
            <span className="block text-xs uppercase tracking-widest text-neutral-500">Order ID (save it for tracking)</span>
            <span className="num-font text-3xl text-zred">{order.id}</span>
          </div>
          <dl className="mt-6 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-neutral-400">Items</dt><dd>{order.items.reduce((s, i) => s + i.qty, 0)} pcs · {bdt(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-400">Payment</dt><dd>{order.payment}</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-400">Total</dt><dd className="num-font text-lg text-zred">{bdt(order.total)}</dd></div>
          </dl>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button onClick={() => { clearCart(); nav('/track-order?id=' + order.id) }} className="btn btn-red">Track this order</button>
            <button onClick={() => { clearCart(); nav('/invoice/' + order.id) }} className="btn btn-dark"><FileText size={15} /> View invoice</button>
            <Link to="/shop" className="btn btn-ghost">Continue shopping</Link>
          </div>
          <p className="mt-6 text-xs text-neutral-500">This is a demonstration prototype — no payment was processed and no real order will be fulfilled.</p>
        </div>
      </div>
    )
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="h-display text-4xl">Nothing to check out</h1>
        <Link to="/shop" className="btn btn-red mt-8">Shop jerseys</Link>
      </div>
    )
  }

  /* §25.4 — hard gate: no checkout while any cart restriction is violated */
  if (!validation.ok) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 md:py-24">
        <div className="card p-8">
          <span className="mx-auto grid h-16 w-16 place-items-center border border-amber-500/40 bg-amber-500/10 text-amber-400"><ShieldAlert size={30} /></span>
          <h1 className="h-display mt-6 text-center text-4xl">Checkout <span className="text-amber-400">Blocked</span></h1>
          <p className="mt-3 text-center text-sm text-neutral-400">Cart restrictions are currently violated. Your items were not removed — resolve the issues below and return to checkout.</p>
          <ul className="mt-6 space-y-2 border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200/90">
            {validation.violations.map((v, i) => <li key={i}>· {v.message}</li>)}
          </ul>
          <div className="mt-8 flex justify-center gap-3">
            <Link to="/cart" className="btn btn-red">Back to cart</Link>
            <Link to="/shop" className="btn btn-ghost">Continue shopping</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-12">
      {/* stepper */}
      <div className="flex items-center gap-2">
        {STEPS.slice(0, 3).map((s, i) => (
          <React.Fragment key={s}>
            <span className={cx('flex items-center gap-2 font-cond text-xs font-semibold uppercase tracking-widest', step >= i ? 'text-zred' : 'text-neutral-500')}>
              <span className={cx('grid h-7 w-7 place-items-center border', step >= i ? 'border-zred bg-zred text-white' : 'border-line')}>{i + 1}</span>
              <span className="max-md:hidden">{s}</span>
            </span>
            {i < 2 && <span className={cx('h-px w-8', step > i ? 'bg-zred' : 'bg-line')} />}
          </React.Fragment>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          {step === 0 && (
            <>
              <h2 className="h-display text-3xl">Delivery <span className="text-zred">Information</span></h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs text-neutral-500">Full name</label>
                  <input value={form.name} onChange={(e) => set({ name: e.target.value })} className="field" placeholder="Rakib Hasan" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-neutral-500">Email</label>
                  <input value={form.email} onChange={(e) => set({ email: e.target.value })} type="email" className="field" placeholder="you@example.com" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-neutral-500">Phone</label>
                  <input value={form.phone} onChange={(e) => set({ phone: e.target.value })} className="field" placeholder="+880 1XXX-XXXXXX" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs text-neutral-500">Street address</label>
                  <input value={form.line1} onChange={(e) => set({ line1: e.target.value })} className="field" placeholder="House / Road / Block" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-neutral-500">Area</label>
                  <input value={form.area} onChange={(e) => set({ area: e.target.value })} className="field" placeholder="Banani" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs text-neutral-500">City</label>
                    <input value={form.city} onChange={(e) => set({ city: e.target.value })} className="field" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-neutral-500">Postcode</label>
                    <input value={form.postcode} onChange={(e) => set({ postcode: e.target.value })} className="field" />
                  </div>
                </div>
              </div>
              <div className="mt-8 flex gap-3">
                <button onClick={() => validateStep0() && setStep(1)} className="btn btn-red">Continue to shipping</button>
                <Link to="/cart" className="btn btn-ghost"><ChevronLeft size={15} /> Back to cart</Link>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="h-display text-3xl">Shipping <span className="text-zred">Method</span></h2>
              <div className="mt-6 space-y-3">
                {activeZones.map((z) => (
                  <button key={z.id} onClick={() => set({ zone: z.id })}
                    className={cx('card flex w-full items-center gap-4 p-4 text-left transition-all', form.zone === z.id ? 'border-zred' : 'hover:border-white/30')}>
                    <span className={cx('grid h-5 w-5 place-items-center rounded-full border-2', form.zone === z.id ? 'border-zred' : 'border-line')}>
                      {form.zone === z.id && <span className="h-2.5 w-2.5 rounded-full bg-zred" />}
                    </span>
                    <span className="flex-1">
                      <span className="font-cond font-semibold uppercase tracking-wide">{z.zone} — {bdt(z.fee)}</span>
                      <span className="block text-xs text-neutral-400">{z.time} · {z.courier}</span>
                    </span>
                    {coupon?.kind === 'shipping' && <span className="chip bg-emerald-500/15 text-emerald-400">Free by coupon</span>}
                  </button>
                ))}
              </div>
              <div className="mt-6">
                <label className="mb-1.5 block text-xs text-neutral-500">Order notes (optional)</label>
                <textarea value={form.notes} onChange={(e) => set({ notes: e.target.value })} rows={3} className="field resize-none" placeholder="Landmark, delivery window…" />
              </div>
              <div className="mt-8 flex gap-3">
                <button onClick={() => setStep(2)} className="btn btn-red">Continue to payment</button>
                <button onClick={() => setStep(0)} className="btn btn-ghost"><ChevronLeft size={15} /> Back</button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="h-display text-3xl">Payment <span className="text-zred">Method</span></h2>
              <div className="mt-6 space-y-3">
                {[
                  settings.codEnabled && { id: 'cod', t: 'Cash on Delivery', d: 'Pay the courier when your kit arrives' },
                  settings.bkashEnabled && { id: 'bkash', t: 'bKash', d: 'Instant payment from your bKash wallet (demo)' },
                  settings.nagadEnabled && { id: 'nagad', t: 'Nagad', d: 'Pay via Nagad wallet (demo)' },
                  settings.cardEnabled && { id: 'card', t: 'Card — VISA / Mastercard', d: 'Demo card, no real charge' },
                ].filter(Boolean).map((m: any) => (
                  <button key={m.id} onClick={() => set({ payment: m.id })}
                    className={cx('card flex w-full items-center gap-4 p-4 text-left transition-all', form.payment === m.id ? 'border-zred' : 'hover:border-white/30')}>
                    <span className={cx('grid h-5 w-5 place-items-center rounded-full border-2', form.payment === m.id ? 'border-zred' : 'border-line')}>
                      {form.payment === m.id && <span className="h-2.5 w-2.5 rounded-full bg-zred" />}
                    </span>
                    <CreditCard size={18} className="text-zred" />
                    <span className="flex-1">
                      <span className="font-cond font-semibold uppercase tracking-wide">{m.t}</span>
                      <span className="block text-xs text-neutral-400">{m.d}</span>
                    </span>
                  </button>
                ))}
              </div>
              {form.payment === 'bkash' && (
                <div className="mt-4 max-w-xs">
                  <label className="mb-1.5 block text-xs text-neutral-500">bKash number</label>
                  <input value={form.bkashNumber} onChange={(e) => set({ bkashNumber: e.target.value.replace(/\D/g, '').slice(0, 11) })} className="field" placeholder="01XXXXXXXXX" />
                  <p className="mt-2 text-xs text-neutral-500">Merchant: <b className="text-neutral-300">{settings.bkashMerchant}</b> (demo)</p>
                </div>
              )}
              {form.payment === 'card' && (
                <div className="mt-4 max-w-sm">
                  <label className="mb-1.5 block text-xs text-neutral-500">Card number (demo)</label>
                  <input value={form.cardNumber} onChange={(e) => set({ cardNumber: e.target.value.replace(/[^\d]/g, '').replace(/(.{4})/g, '$1 ').trim().slice(0, 19) })} className="field" placeholder="4111 1111 1111 1111" />
                </div>
              )}
              {/* admin-configured instructions (Phase 3 payment management) */}
              {settings.paymentNotes?.[form.payment as keyof typeof settings.paymentNotes] && (
                <p className="mt-4 border border-dashed border-line bg-panel/40 p-3 text-xs text-neutral-400">
                  {settings.paymentNotes[form.payment as keyof typeof settings.paymentNotes]}
                </p>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                <button onClick={confirmOrder} className="btn btn-red !px-8">Place demo order · {bdt(total)}</button>
                <button onClick={() => setStep(1)} className="btn btn-ghost"><ChevronLeft size={15} /> Back</button>
              </div>
              <p className="mt-4 flex items-center gap-2 text-xs text-neutral-500"><Truck size={13} className="text-zred" /> By placing this demo order you accept that no real transaction occurs.</p>
            </>
          )}
        </div>

        {/* order summary */}
        <aside className="h-fit lg:sticky lg:top-24">
          <div className="card p-6">
            <h2 className="font-display text-xl">YOUR ORDER</h2>
            <div className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
              {cart.map((c, i) => {
                const p = products.find((x) => x.id === c.productId)!
                return (
                  <div key={i} className="flex items-center gap-3">
                    <span className="relative h-14 w-12 shrink-0 overflow-hidden bg-charcoal">
                      <ProductVisual product={p} name={c.customName} number={c.customNumber} className="h-full w-full" />
                      <span className="absolute right-0 top-0 bg-zred px-1.5 text-[10px] font-bold">{c.qty}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-cond text-xs font-semibold uppercase tracking-wide">{p.name}</span>
                      <span className="text-[11px] text-neutral-500">{p.isJersey ? `Size ${c.size} · ${c.version}` : 'One size'}{c.customName ? ` · ${c.customName} ${c.customNumber ?? ''}` : ''}</span>
                    </span>
                  </div>
                )
              })}
            </div>
            <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-400">Subtotal</dt><dd className="num-font">{bdt(cartSubtotal)}</dd></div>
              {discount > 0 && <div className="flex justify-between text-emerald-400"><dt>Discount ({coupon?.code})</dt><dd className="num-font">−{bdt(discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-neutral-400">Shipping {zone ? `(${zone.zone})` : ''}</dt><dd className="num-font">{shipping === 0 ? <span className="text-emerald-400">FREE</span> : bdt(shipping)}</dd></div>
              <div className="flex justify-between border-t border-line pt-3 text-lg"><dt className="font-cond font-semibold uppercase">Total</dt><dd className="num-font text-2xl text-zred">{bdt(total)}</dd></div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  )
}
