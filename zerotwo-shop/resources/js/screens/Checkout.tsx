import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from '../lib/router'
import { CheckCircle2, CreditCard, Truck, ChevronLeft, ShieldAlert, FileText } from 'lucide-react'
import { useStore } from '../lib/store'
import { bdt, cx, lineTotal } from '../lib/utils'
import { validateCart, type CartContext, type CartViolation } from '../lib/cartRules'
import { serverPlaceOrder } from '../lib/api'
import ProductVisual from '../components/ProductVisual'
import { Field } from '../components/ui'
import type { Order } from '../lib/types'

const STEPS = ['Information', 'Shipping', 'Payment', 'Done']

/* ------------------------------------------------------------------ */
/* Phase 2 — inline checkout validation helpers                        */
/* ------------------------------------------------------------------ */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function emailError(v: string): string | null {
  if (!v.trim()) return 'Email is required.'
  if (!EMAIL_RE.test(v.trim())) return 'Enter a valid email address.'
  return null
}

/** Normalize a BD mobile: strips spaces/dashes; a +880/880 prefix replaces the
    leading 0, so it is restored (e.g. "+880 1712-345678" → "01712345678"). */
function normalizeBdPhone(v: string): string {
  const cleaned = v.replace(/[\s()-]/g, '')
  if (/^\+?880/.test(cleaned)) return '0' + cleaned.replace(/^\+?880/, '')
  return cleaned
}

function bdPhoneError(v: string, requiredMsg = 'Phone number is required.'): string | null {
  const digits = normalizeBdPhone(v)
  if (!digits) return requiredMsg
  if (!/^01[3-9]\d{8}$/.test(digits)) return 'Enter a valid BD mobile — 01XXXXXXXXX (11 digits).'
  return null
}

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
  /* Phase 2.3 — saved-address picker: the form still seeds from the default
     saved address, but the choice is now explicit (radio cards above the form). */
  const savedAddresses = session?.addresses ?? []
  const defaultAddr = savedAddresses.find((a) => a.isDefault)

  const [form, setForm] = useState({
    name: session?.name ?? '',
    email: session?.email ?? '',
    phone: session?.phone ?? '',
    line1: defaultAddr?.line1 ?? '',
    area: defaultAddr?.area ?? '',
    city: defaultAddr?.city ?? 'Dhaka',
    postcode: defaultAddr?.postcode ?? '1212',
    zone: shipZones.find((z) => z.active)?.id ?? '',
    payment: 'cod',
    bkashNumber: '',
    cardNumber: '',
    notes: '',
  })
  const [addrPick, setAddrPick] = useState<string | 'new'>(defaultAddr ? defaultAddr.id : 'new')
  const [order, setOrder] = useState<Order | null>(null)

  /* Phase 2.2 — per-field inline validation state */
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [showAllErrors, setShowAllErrors] = useState(false)
  /* Phase 4 — server-side §25.4 verdicts that blocked the placement attempt */
  const [serverViolations, setServerViolations] = useState<CartViolation[]>([])

  /* §25.4 — full cart validation before checkout (re-checked on every change) */
  const ctx: CartContext = { limits, productLimits, customerLimits, products, settings, session, orders, cart }
  const validation = useMemo(() => validateCart(ctx), [cart, limits, productLimits, customerLimits, session, orders, products, settings])

  const activeZones = shipZones.filter((z) => z.active)
  const zone = activeZones.find((z) => z.id === form.zone) ?? activeZones[0]

  const discount = useMemo(() => !coupon ? 0 : coupon.kind === 'percent' ? Math.round(cartSubtotal * coupon.value / 100) : coupon.kind === 'fixed' ? coupon.value : 0, [coupon, cartSubtotal])
  const shipping = coupon?.kind === 'shipping' ? 0 : (zone?.fee ?? 0)
  const total = Math.max(0, cartSubtotal - discount) + shipping
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  /* Phase 2.2 — per-field inline validation (required fields, email format,
     BD mobile 01XXXXXXXXX). An error shows once its field is blurred or once
     the user tries to continue with invalid values — not while typing fresh. */
  const errors: Record<string, string | null> = useMemo(() => ({
    name: form.name.trim() ? null : 'Full name is required.',
    email: emailError(form.email),
    phone: bdPhoneError(form.phone),
    line1: form.line1.trim() ? null : 'Street address is required.',
    area: form.area.trim() ? null : 'Area is required.',
  }), [form])
  const payErrors: Record<string, string | null> = useMemo(() => ({
    bkashNumber: form.payment === 'bkash' ? bdPhoneError(form.bkashNumber, 'bKash number is required.') : null,
    cardNumber: form.payment === 'card'
      ? (form.cardNumber.replace(/\s/g, '').length >= 12 ? null : 'Enter a demo card number (12–16 digits).')
      : null,
  }), [form])
  const err = (f: string, map: Record<string, string | null> = errors): string | undefined =>
    (touched[f] || showAllErrors) ? (map[f] ?? undefined) : undefined
  const touch = (f: string) => setTouched((t) => ({ ...t, [f]: true }))

  /* Phase 2.3 — apply a saved address (or clear the block for a new one) */
  const pickAddress = (id: string | 'new') => {
    setAddrPick(id)
    if (id === 'new') {
      setForm((f) => ({ ...f, line1: '', area: '' }))
      setTouched({})
      setShowAllErrors(false)
      return
    }
    const a = savedAddresses.find((x) => x.id === id)
    if (!a) return
    setForm((f) => ({ ...f, name: a.name || f.name, phone: a.phone || f.phone, line1: a.line1, area: a.area, city: a.city, postcode: a.postcode }))
    setTouched({})
    setShowAllErrors(false)
  }

  /* keep the zone valid when admin edits zones or on first load */
  useEffect(() => {
    if (!zone && form.zone !== activeZones[0]?.id) set({ zone: activeZones[0]?.id ?? '' })
  }, [activeZones.length])

  const validateStep0 = () => {
    const bad = ['name', 'email', 'phone', 'line1', 'area'].filter((f) => errors[f])
    if (bad.length) {
      setShowAllErrors(true)
      toast('Please fix the highlighted fields below', 'warn')
      return false
    }
    return true
  }

  const confirmOrder = async () => {
    /* §25.4 — client-side re-validation = instant feedback only (Phase 4) */
    const re = validateCart({ limits, productLimits, customerLimits, products, settings, session, orders, cart })
    if (!re.ok) { toast(re.violations[0].message, 'warn'); return }
    /* Phase 2.2 — payment fields validate inline too; this is the final gate */
    const payBad = form.payment === 'bkash' ? payErrors.bkashNumber
      : form.payment === 'card' ? payErrors.cardNumber : null
    if (payBad) {
      setShowAllErrors(true)
      setTouched((t) => ({ ...t, bkashNumber: true, cardNumber: true }))
      toast('Please fix the highlighted payment field', 'warn')
      return
    }
    const payload = {
      email: form.email,
      items: cart.map((c) => {
        const p = products.find((x) => x.id === c.productId)!
        return {
          productId: p.id, size: c.size, version: c.version, qty: c.qty,
          customName: c.customName, customNumber: c.customNumber,
        }
      }),
      address: { name: form.name, phone: form.phone, line1: form.line1, area: form.area, city: form.city, postcode: form.postcode },
      payment: form.payment,
      coupon: coupon?.code,
      notes: form.notes || undefined,
      zone: zone?.zone,
    }
    /* Phase 4 — the server is the authoritative gate: it re-runs the §25.4
       engine against DATABASE limits and purchase history, writes the real
       order row and returns the canonical order (id, timeline, invoice). */
    const server = await serverPlaceOrder(payload)
    if (server && !server.ok) {
      setServerViolations(server.violations ?? [])
      toast(server.error ?? server.violations?.[0]?.message ?? 'Order rejected by the store rules', 'warn')
      return
    }
    const serverOrder = server?.ok ? server.order : null
    const o = placeOrder({
      userId: session?.id,
      email: form.email,
      items: cart.map((c) => {
        const p = products.find((x) => x.id === c.productId)!
        return {
          productId: p.id, name: p.name, team: p.team, size: c.size, version: c.version, qty: c.qty,
          /* Phase 5: unit must match the cart line exactly — size surcharge,
             version upcharge, product discount AND print fees (lineTotal/qty). */
          unit: serverOrder?.items?.find((i) => i.productId === p.id
            && i.size === c.size && i.version === c.version
            && i.qty === c.qty && i.customName === c.customName && i.customNumber === c.customNumber)?.unit
            ?? lineTotal(p, c.size, c.version, 1, c.customName, c.customNumber, settings),
          customName: c.customName, customNumber: c.customNumber,
        }
      }),
      subtotal: serverOrder?.subtotal ?? cartSubtotal,
      discount: serverOrder?.discount ?? discount,
      shipping: serverOrder?.shipping ?? shipping,
      total: serverOrder?.total ?? total,
      coupon: serverOrder?.coupon ?? coupon?.code,
      address: { name: form.name, phone: form.phone, line1: form.line1, area: form.area, city: form.city, postcode: form.postcode },
      payment: form.payment === 'cod' ? 'Cash on Delivery' : form.payment === 'bkash' ? 'bKash' : form.payment === 'nagad' ? 'Nagad' : 'Card (Demo)',
      status: 'Pending' as const,
      notes: form.notes || undefined,
      zone: zone?.zone,
    })
    if (serverOrder) {
      /* the server row is canonical — align the local snapshot with it */
      o.id = serverOrder.id
      o.invoiceNo = serverOrder.invoiceNo
      o.timeline = serverOrder.timeline
      o.createdAt = serverOrder.createdAt
      o.status = serverOrder.status
    } else {
      /* API unreachable — pure-demo fallback keeps the storefront usable */
      applyCouponUse(coupon?.code ?? '')
    }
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
            {serverViolations.length > 0 && (
              <li className="mt-2 border-t border-amber-500/30 pt-2 font-cond text-xs uppercase tracking-widest text-amber-400">server-enforced · rejected items</li>
            )}
            {serverViolations.map((v, i) => <li key={`sv-${i}`}>· {v.message}</li>)}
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

              {/* Phase 2.3 — saved-address picker (signed-in customers with saved addresses) */}
              {savedAddresses.length > 0 && (
                <div className="mt-6">
                  <span className="mb-2.5 block text-xs text-neutral-500">Saved addresses — deliver to one of these, or enter a new one</span>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {savedAddresses.map((a) => (
                      <button key={a.id} type="button" onClick={() => pickAddress(a.id)}
                        className={cx('card flex items-start gap-3 p-4 text-left transition-all', addrPick === a.id ? 'border-zred' : 'hover:border-white/30')}>
                        <span className={cx('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2', addrPick === a.id ? 'border-zred' : 'border-line')}>
                          {addrPick === a.id && <span className="h-2.5 w-2.5 rounded-full bg-zred" />}
                        </span>
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2 font-cond text-sm font-semibold uppercase tracking-wide">
                            {a.label}
                            {a.isDefault && <span className="chip bg-zred/15 !px-1.5 !py-0.5 text-[9px] text-zred">Default</span>}
                          </span>
                          <span className="mt-1 block text-xs leading-relaxed text-neutral-400">
                            {a.name} · {a.phone}<br />{a.line1}, {a.area}, {a.city} {a.postcode}
                          </span>
                        </span>
                      </button>
                    ))}
                    <button type="button" onClick={() => pickAddress('new')}
                      className={cx('card flex items-start gap-3 p-4 text-left transition-all', addrPick === 'new' ? 'border-zred' : 'hover:border-white/30')}>
                      <span className={cx('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2', addrPick === 'new' ? 'border-zred' : 'border-line')}>
                        {addrPick === 'new' && <span className="h-2.5 w-2.5 rounded-full bg-zred" />}
                      </span>
                      <span className="min-w-0">
                        <span className="font-cond text-sm font-semibold uppercase tracking-wide">New address</span>
                        <span className="mt-1 block text-xs text-neutral-400">Enter a different delivery address below.</span>
                      </span>
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Full name" error={err('name')}>
                    <input value={form.name} onChange={(e) => set({ name: e.target.value })} onBlur={() => touch('name')} className={cx('field', err('name') && 'field-invalid')} placeholder="Rakib Hasan" />
                  </Field>
                </div>
                <Field label="Email" error={err('email')}>
                  <input value={form.email} onChange={(e) => set({ email: e.target.value })} onBlur={() => touch('email')} type="email" className={cx('field', err('email') && 'field-invalid')} placeholder="you@example.com" />
                </Field>
                <Field label="Phone" hint="BD mobile 01XXXXXXXXX" error={err('phone')}>
                  <input value={form.phone} onChange={(e) => set({ phone: e.target.value })} onBlur={() => touch('phone')} inputMode="tel" className={cx('field', err('phone') && 'field-invalid')} placeholder="01712-345678" />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Street address" error={err('line1')}>
                    <input value={form.line1} onChange={(e) => set({ line1: e.target.value })} onBlur={() => touch('line1')} className={cx('field', err('line1') && 'field-invalid')} placeholder="House / Road / Block" />
                  </Field>
                </div>
                <Field label="Area" error={err('area')}>
                  <input value={form.area} onChange={(e) => set({ area: e.target.value })} onBlur={() => touch('area')} className={cx('field', err('area') && 'field-invalid')} placeholder="Banani" />
                </Field>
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
                  <Field label="bKash number" error={err('bkashNumber', payErrors)}>
                    <input value={form.bkashNumber} onChange={(e) => set({ bkashNumber: e.target.value.replace(/\D/g, '').slice(0, 11) })} onBlur={() => touch('bkashNumber')} inputMode="numeric" className={cx('field', err('bkashNumber', payErrors) && 'field-invalid')} placeholder="01XXXXXXXXX" />
                  </Field>
                  <p className="mt-2 text-xs text-neutral-500">Merchant: <b className="text-neutral-300">{settings.bkashMerchant}</b> (demo)</p>
                </div>
              )}
              {form.payment === 'card' && (
                <div className="mt-4 max-w-sm">
                  <Field label="Card number (demo)" error={err('cardNumber', payErrors)}>
                    <input value={form.cardNumber} onChange={(e) => set({ cardNumber: e.target.value.replace(/[^\d]/g, '').replace(/(.{4})/g, '$1 ').trim().slice(0, 19) })} onBlur={() => touch('cardNumber')} inputMode="numeric" className={cx('field', err('cardNumber', payErrors) && 'field-invalid')} placeholder="4111 1111 1111 1111" />
                  </Field>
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
