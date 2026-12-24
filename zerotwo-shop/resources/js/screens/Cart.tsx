import {  useState  } from 'react'
import { Link } from 'react-router-dom'
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight, Printer, Tag } from 'lucide-react'
import { useStore } from '../lib/store'
import { bdt, lineTotal, cx } from '../lib/utils'
import ProductVisual from '../components/ProductVisual'

export default function Cart() {
  const {
    cart, products, settings, updateCartQty, removeCartItem, clearCart,
    cartSubtotal, coupons, validateCoupon, toast,
  } = useStore()
  const [code, setCode] = useState('')
  const [applied, setApplied] = useState<{ code: string; kind: string; value: number } | null>(null)

  const activeCoupons = coupons.filter((c) => c.active)
  const discount = !applied ? 0
    : applied.kind === 'percent' ? Math.round(cartSubtotal * applied.value / 100)
    : applied.kind === 'fixed' ? applied.value
    : 0
  const freeShip = applied?.kind === 'shipping' || cartSubtotal - discount >= settings.freeShipOver
  const shipping = cart.length === 0 ? 0 : freeShip ? 0 : settings.shipDhaka
  const total = Math.max(0, cartSubtotal - discount) + shipping
  const freeShipProgress = Math.min(1, cartSubtotal / settings.freeShipOver)

  const apply = (c: string) => {
    const r = validateCoupon(c, cartSubtotal)
    if (!r.ok) { toast(r.error ?? 'Invalid code', 'warn'); return }
    setApplied({ code: r.coupon!.code, kind: r.coupon!.kind, value: r.coupon!.value })
    toast(`Coupon ${r.coupon!.code} applied`)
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

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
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
              return (
                <div key={`${item.productId}-${item.size}-${item.version}-${idx}`} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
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
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-stretch border border-line">
                      <button onClick={() => updateCartQty(idx, item.qty - 1)} className="grid h-9 w-9 place-items-center hover:bg-panel" aria-label="Decrease"><Minus size={14} /></button>
                      <span className="grid h-9 w-9 place-items-center num-font">{item.qty}</span>
                      <button onClick={() => updateCartQty(idx, item.qty + 1)} className="grid h-9 w-9 place-items-center hover:bg-panel" aria-label="Increase"><Plus size={14} /></button>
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
            <button onClick={() => { clearCart(); toast('Cart cleared') }} className="btn btn-ghost">Clear cart</button>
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
              {applied && (
                <p className="mt-2 flex items-center justify-between text-xs text-emerald-400">
                  <span>{applied.code} applied ✓</span>
                  <button onClick={() => setApplied(null)} className="text-neutral-500 hover:text-white">remove</button>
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
              {discount > 0 && <div className="flex justify-between text-emerald-400"><dt>Discount ({applied?.code})</dt><dd className="num-font">−{bdt(discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-neutral-400">Shipping (Dhaka)</dt><dd className="num-font">{shipping === 0 ? <span className="text-emerald-400">FREE</span> : bdt(shipping)}</dd></div>
              <div className="flex justify-between border-t border-line pt-4 text-lg"><dt className="font-cond font-semibold uppercase">Total</dt><dd className="num-font text-2xl text-zred">{bdt(total)}</dd></div>
            </dl>

            <Link to={cx('/checkout') + (applied ? `?coupon=${applied.code}` : '')} className="btn btn-red mt-6 w-full !py-4">Proceed to Checkout <ArrowRight size={16} /></Link>
            <p className="mt-3 text-center text-[11px] leading-relaxed text-neutral-500">
              Demonstration checkout — no real payment is processed.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
