import {  useEffect, useMemo, useState  } from 'react'
import { Link } from '../lib/router'
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight, Printer, Tag, ShieldAlert, ServerCog } from 'lucide-react'
import { useStore } from '../lib/store'
import { bdt, lineTotal, cx } from '../lib/utils'
import { validateCart, maxAddableForProduct, type CartContext } from '../lib/cartRules'
import { serverValidateCart } from '../lib/api'
import ProductVisual from '../components/ProductVisual'
import { ConfirmDialog } from '../components/ui'

export default function Cart() {
  const {
    cart, products, settings, updateCartQty, removeCartItem, clearCart,
    cartSubtotal, coupons, toast, appliedCoupon, applyCouponToCart, removeCoupon,
    limits, productLimits, customerLimits, session, orders,
  } = useStore()
  const [code, setCode] = useState('')
  const [confirmingClear, setConfirmingClear] = useState(false)

  /* §25.4 — live cart validation (recomputed on every cart/limits change) */
  const ctx: CartContext = { limits, productLimits, customerLimits, products, settings, session, orders, cart }
  const validation = useMemo(() => validateCart(ctx), [cart, limits, productLimits, customerLimits, session, orders, products, settings])

  /* Phase 4 — the authoritative verdict comes from the server rules engine
     (database limits + purchase history). Client checks stay as instant
     feedback; when the API is unreachable we fall back to the client verdict. */
  const [serverVerdict, setServerVerdict] = useState<{ ok: boolean; violations: typeof validation.violations } | null>(null)
  useEffect(() => {
    let live = true
    const t = setTimeout(async () => {
      const v = await serverValidateCart(cart)
      if (live) setServerVerdict(v)
    }, 500)
    return () => { live = false; clearTimeout(t) }
  }, [cart])
  const violations = serverVerdict ? (serverVerdict.ok ? [] : serverVerdict.violations) : validation.violations
  const serverEnforced = serverVerdict !== null

  const activeCoupons = coupons.filter((c) => c.active)
  /* Phase 1 — the coupon lives in the store now, so it survives navigation/reload. */
  const discount = !appliedCoupon ? 0
    : appliedCoupon.kind === 'percent' ? Math.round(cartSubtotal * appliedCoupon.value / 100)
    : appliedCoupon.kind === 'fixed' ? appliedCoupon.value
    : 0
  const freeShip = appliedCoupon?.kind === 'shipping' || cartSubtotal - discount >= settings.freeShipOver
  const shipping = cart.length === 0 ? 0 : freeShip ? 0 : settings.shipDhaka
  const total = Math.max(0, cartSubtotal - discount) + shipping
  const freeShipProgress = Math.min(1, cartSubtotal / settings.freeShipOver)

  const apply = (c: string) => {
    const r = applyCouponToCart(c, cartSubtotal)
    if (!r.ok) { toast(r.error ?? 'Invalid code', 'warn'); return }
    toast(`Coupon ${r.coupon!.code} applied`)
  }

  const changeQty = (idx: number, qty: number) => {
    const r = updateCartQty(idx, qty)
    if (r.message) toast(r.message, 'warn')
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <ShoppingBag size={56} className="mx-auto text-zred/50" />
        <h1 className="h-display mt-6 text-4xl">Your cart is empty</h1>
        <p className="mt-3 text-neutral-400">The locker is open — pick a kit, add your name and number.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/shop" className="btn btn-red">Shop jerseys</Link>
          <Link to="/shop/cricket" className="btn btn-ghost">Cricket kits</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-12">
      <h1 className="h-display text-4xl md:text-5xl">Shopping <span className="text-zred">Cart</span></h1>
      <p className="mt-2 text-sm text-neutral-400">{cart.reduce((s, c) => s + c.qty, 0)} item(s) · prices include size surcharges and print fees</p>

      {/* §25.4 — validation warnings (rules changed or limits exceeded; items are never auto-deleted) */}
      {violations.length > 0 && (
        <div className="mt-6 border border-amber-500/40 bg-amber-500/10 p-4">
          <div className="flex items-center gap-2 font-cond text-sm font-semibold uppercase tracking-widest text-amber-400">
            {serverEnforced ? <ServerCog size={16} /> : <ShieldAlert size={16} />} Cart restrictions ({violations.length}){serverEnforced && ' · server-enforced'}
          </div>
          <ul className="mt-2.5 space-y-1.5 text-sm text-amber-200/90">
            {violations.map((v, i) => (
              <li key={i}>· {v.message}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-amber-200/60">
            Checkout is blocked until these are resolved — your items stay in the cart.
          </p>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          {/* free shipping progress */}
          <div className="card mb-5 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="inline-flex items-center gap-2 text-neutral-300">
                <Tag size={14} className="text-zred" />
                {freeShip ? 'You unlocked FREE shipping' : `Add ${bdt(settings.freeShipOver - cartSubtotal)} more for FREE shipping`}
              </span>
              <span className="num-font text-zred">{bdt(Math.min(cartSubtotal, settings.freeShipOver))} / {bdt(settings.freeShipOver)}</span>
            </div>
            <div className="mt-3 h-1.5 bg-panel2"><div className="h-full bg-zred transition-all duration-500" style={{ width: `${freeShipProgress * 100}%` }} /></div>
          </div>

          <div className="space-y-4">
            {cart.map((item, idx) => {
              const p = products.find((x) => x.id === item.productId)
              if (!p) return null
              const lt = lineTotal(p, item.size, item.version, item.qty, item.customName, item.customNumber, settings)
              const max = maxAddableForProduct(p, ctx)
              // max = additional units addable; the line is capped only when none remain (§25.2/§25.4).
              const lineHasMax = max !== null && max === 0
              const flagged = violations.some((v) => v.productId === p.id)
              const perLineMax = max !== null ? item.qty + max : null
              return (
                <div key={`${item.productId}-${item.size}-${item.version}-${idx}`} className={cx('card flex flex-col gap-4 p-4 sm:flex-row sm:items-center', flagged && 'border-amber-500/40')}>
                  <Link to={`/product/${p.slug}`} className="block h-28 w-24 shrink-0 overflow-hidden bg-charcoal">
                    <ProductVisual product={p} name={item.customName} number={item.customNumber} className="h-full w-full" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/product/${p.slug}`} className="font-cond font-semibold uppercase tracking-wide hover:text-zred">{p.name}</Link>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                      {p.isJersey ? (
                        <>
                          <span className="chip bg-white/10 text-neutral-300">Size {item.size}</span>
                          <span className="chip bg-white/10 text-neutral-300">{item.version === 'player' ? 'Player version' : 'Fan version'}</span>
                          {item.customName && <span className="chip bg-zred/15 text-zred">“{item.customName}”</span>}
                          {item.customNumber && <span className="chip bg-zred/15 text-zred">#{item.customNumber}</span>}
                        </>
                      ) : (
                        <span className="chip bg-white/10 text-neutral-300">One size</span>
                      )}
                    </div>
                    <div className="mt-2 text-xs text-neutral-500">
                      {p.isJersey && (item.customName || item.customNumber) && (
                        <span className="inline-flex items-center gap-1"><Printer size={12} className="text-zred" />
                          print fee {bdt((item.customName ? settings.customNameFee : 0) + (item.customNumber ? settings.customNumberFee : 0))} · </span>
                      )}
                      {bdt(lt / item.qty)} × {item.qty}
                    </div>
                    {/* §25.4 — remaining available purchase quantity */}
                    {max !== null && (
                      <div className={cx('mt-1.5 text-[11px]', lineHasMax ? 'text-amber-400' : 'text-emerald-400')}>
                        {max === 0
                          ? 'No more units allowed for this product'
                          : lineHasMax
                            ? `Purchase limit reached (${item.qty}${perLineMax ? ` of ${perLineMax}` : ''})`
                            : `${max} more unit${max === 1 ? '' : 's'} allowed${perLineMax ? ` · limit ${perLineMax}` : ''}`}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-stretch border border-line">
                      <button onClick={() => changeQty(idx, item.qty - 1)} className="grid h-9 w-9 place-items-center hover:bg-panel" aria-label="Decrease"><Minus size={14} /></button>
                      <span className="grid h-9 w-9 place-items-center num-font">{item.qty}</span>
                      <button
                        onClick={() => changeQty(idx, item.qty + 1)}
                        disabled={lineHasMax}
                        className={cx('grid h-9 w-9 place-items-center', lineHasMax ? 'cursor-not-allowed text-neutral-600' : 'hover:bg-panel')}
                        aria-label="Increase"
                      ><Plus size={14} /></button>
                    </div>
                    <span className="num-font min-w-20 text-right text-lg">{bdt(lt)}</span>
                    <button onClick={() => removeCartItem(idx)} className="text-neutral-500 hover:text-zred" aria-label="Remove"><Trash2 size={17} /></button>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/shop" className="btn btn-dark">← Continue shopping</Link>
            <button onClick={() => setConfirmingClear(true)} className="btn btn-ghost">Clear cart</button>
          </div>
        </div>

        {/* summary */}
        <aside className="h-fit lg:sticky lg:top-24">
          <div className="card p-6">
            <h2 className="font-display text-xl">ORDER SUMMARY</h2>

            {/* coupon */}
            <div className="mt-5">
              <div className="flex gap-2">
                <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Promo code" className="field !py-2.5 flex-1" />
                <button onClick={() => apply(code)} className="btn btn-dark !px-4 !py-2.5">Apply</button>
              </div>
              {appliedCoupon && (
                <p className="mt-2 flex items-center justify-between text-xs text-emerald-400">
                  <span>{appliedCoupon.code} applied ✓</span>
                  <button onClick={() => removeCoupon()} className="text-neutral-500 hover:text-white">remove</button>
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeCoupons.map((c) => (
                  <button key={c.id} onClick={() => { setCode(c.code); apply(c.code) }} className="chip border border-dashed border-zred/50 text-zred hover:bg-zred/10" title={`Min order ৳${c.minOrder}`}>
                    {c.code} · {c.kind === 'percent' ? `${c.value}%` : c.kind === 'fixed' ? bdt(c.value) : 'Free ship'}
                  </button>
                ))}
              </div>
            </div>

            <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-400">Subtotal</dt><dd className="num-font">{bdt(cartSubtotal)}</dd></div>
              {discount > 0 && <div className="flex justify-between text-emerald-400"><dt>Discount ({appliedCoupon?.code})</dt><dd className="num-font">−{bdt(discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-neutral-400">Shipping (Dhaka)</dt><dd className="num-font">{shipping === 0 ? <span className="text-emerald-400">FREE</span> : bdt(shipping)}</dd></div>
              <div className="flex justify-between border-t border-line pt-4 text-lg"><dt className="font-cond font-semibold uppercase">Total</dt><dd className="num-font text-2xl text-zred">{bdt(total)}</dd></div>
            </dl>

            {/* §25.4 — checkout is blocked while any cart restriction is violated */}
            {validation.ok ? (
              <Link to={cx('/checkout') + (appliedCoupon ? `?coupon=${appliedCoupon.code}` : '')} className="btn btn-red mt-6 w-full !py-4">Proceed to Checkout <ArrowRight size={16} /></Link>
            ) : (
              <button disabled className="btn btn-red mt-6 w-full !py-4 cursor-not-allowed opacity-50">Checkout blocked — resolve restrictions above</button>
            )}
            <p className="mt-3 text-center text-[11px] leading-relaxed text-neutral-500">
              Demonstration checkout — no real payment is processed.
            </p>
          </div>
        </aside>
      </div>

      {/* Phase 1 — clearing a customized cart is destructive; confirm first. */}
      <ConfirmDialog
        open={confirmingClear}
        onClose={() => setConfirmingClear(false)}
        onConfirm={() => { clearCart(); removeCoupon(); setConfirmingClear(false); toast('Cart cleared') }}
        title="Clear the cart?"
        message="All items — including customized prints — will be removed. This cannot be undone."
        confirmLabel="Clear cart"
      />
    </div>
  )
}
