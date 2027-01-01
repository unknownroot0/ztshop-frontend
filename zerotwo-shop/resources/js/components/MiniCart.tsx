import { useEffect, useMemo } from 'react'
import { Link } from '../lib/router'
import { Minus, Plus, Trash2, ShoppingBag, X, ArrowRight, ShieldAlert, Tag } from 'lucide-react'
import { useStore } from '../lib/store'
import { bdt, cx, lineTotal } from '../lib/utils'
import { maxAddableForProduct, validateCart, type CartContext } from '../lib/cartRules'
import ProductVisual from './ProductVisual'

/* ------------------------------------------------------------------ */
/* Phase 2 — header mini-cart flyout. Preview the bag, tweak           */
/* quantities and jump straight to checkout without leaving the page.  */
/* Click-to-toggle (works on touch too); closes on outside click,      */
/* Escape and any navigation handled by the parent.                    */
/* ------------------------------------------------------------------ */
export default function MiniCart({ open, onClose }: { open: boolean; onClose: () => void }) {
  const {
    cart, products, settings, updateCartQty, removeCartItem, cartSubtotal,
    toast, appliedCoupon, limits, productLimits, customerLimits, session, orders,
  } = useStore()

  useEffect(() => {
    if (!open) return
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [open, onClose])

  /* §25.4 — the flyout respects the same cart restrictions as the cart page */
  const ctx: CartContext = { limits, productLimits, customerLimits, products, settings, session, orders, cart }
  const validation = useMemo(() => validateCart(ctx), [cart, limits, productLimits, customerLimits, session, orders, products, settings])

  const discount = !appliedCoupon ? 0
    : appliedCoupon.kind === 'percent' ? Math.round(cartSubtotal * appliedCoupon.value / 100)
    : appliedCoupon.kind === 'fixed' ? appliedCoupon.value
    : 0
  const total = Math.max(0, cartSubtotal - discount)

  if (!open) return null

  const changeQty = (idx: number, qty: number) => {
    const r = updateCartQty(idx, qty)
    if (r.message) toast(r.message, 'warn')
  }

  return (
    <div
      role="dialog"
      aria-label="Cart preview"
      className="absolute right-0 top-full z-50 w-[min(92vw,380px)] border border-line bg-ink shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)]"
    >
      {/* header */}
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <span className="section-label">
          Your bag{cart.length > 0 && <span className="text-zred"> · {cart.reduce((s, c) => s + c.qty, 0)} item(s)</span>}
        </span>
        <button onClick={onClose} className="grid h-8 w-8 place-items-center text-neutral-400 hover:text-white" aria-label="Close cart preview"><X size={16} /></button>
      </div>

      {cart.length === 0 ? (
        /* empty state */
        <div className="px-4 py-10 text-center">
          <ShoppingBag size={40} className="mx-auto text-zred/50" />
          <p className="mt-4 font-cond font-semibold uppercase tracking-widest text-neutral-300">Your bag is empty</p>
          <p className="mt-1.5 text-xs text-neutral-500">Pick a kit — add your name and number.</p>
          <Link to="/shop" onClick={onClose} className="btn btn-red mt-5 !px-6 !py-2.5">Shop jerseys</Link>
        </div>
      ) : (
        <>
          {/* lines */}
          <div className="max-h-[46vh] overflow-y-auto p-3">
            {cart.map((item, idx) => {
              const p = products.find((x) => x.id === item.productId)
              if (!p) return null
              const lt = lineTotal(p, item.size, item.version, item.qty, item.customName, item.customNumber, settings)
              const max = maxAddableForProduct(p, ctx)
              const lineHasMax = max !== null && max === 0
              return (
                <div key={`${item.productId}-${item.size}-${item.version}-${idx}`} className="flex items-center gap-3 border-b border-line/60 py-3 last:border-b-0">
                  <Link to={`/product/${p.slug}`} onClick={onClose} className="block h-16 w-13 shrink-0 overflow-hidden bg-charcoal" aria-label={p.name}>
                    <ProductVisual product={p} name={item.customName} number={item.customNumber} className="h-full w-full" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/product/${p.slug}`} onClick={onClose} className="block truncate font-cond text-xs font-semibold uppercase tracking-wide hover:text-zred">{p.name}</Link>
                    <div className="mt-0.5 truncate text-[11px] text-neutral-500">
                      {p.isJersey ? `Size ${item.size} · ${item.version === 'player' ? 'Player' : 'Fan'}` : 'One size'}
                      {item.customName ? ` · “${item.customName}” ${item.customNumber ? `#${item.customNumber}` : ''}` : ''}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <span className="flex items-stretch border border-line">
                        <button onClick={() => changeQty(idx, item.qty - 1)} className="grid h-7 w-7 place-items-center hover:bg-panel" aria-label="Decrease quantity"><Minus size={12} /></button>
                        <span className="grid h-7 w-7 place-items-center num-font text-xs">{item.qty}</span>
                        <button
                          onClick={() => changeQty(idx, item.qty + 1)}
                          disabled={lineHasMax}
                          className={cx('grid h-7 w-7 place-items-center', lineHasMax ? 'cursor-not-allowed text-neutral-600' : 'hover:bg-panel')}
                          aria-label="Increase quantity"
                        ><Plus size={12} /></button>
                      </span>
                      <span className="num-font text-xs text-neutral-300">{bdt(lt)}</span>
                      <button onClick={() => { removeCartItem(idx); toast('Item removed') }} className="ml-auto text-neutral-500 hover:text-zred" aria-label="Remove item"><Trash2 size={14} /></button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* §25.4 — checkout stays blocked while restrictions are violated */}
          {!validation.ok && (
            <div className="mx-3 mb-2 border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-200/90">
              <span className="flex items-center gap-1.5 font-cond font-semibold uppercase tracking-widest text-amber-400"><ShieldAlert size={13} /> {validation.violations.length} restriction{validation.violations.length === 1 ? '' : 's'} — checkout blocked</span>
              <Link to="/cart" onClick={onClose} className="mt-1 block underline underline-offset-2 hover:text-amber-200">Review in cart →</Link>
            </div>
          )}

          {/* footer */}
          <div className="border-t border-line p-4">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-400">Subtotal</dt><dd className="num-font">{bdt(cartSubtotal)}</dd></div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <dt className="inline-flex items-center gap-1.5"><Tag size={12} /> {appliedCoupon?.code}</dt>
                  <dd className="num-font">−{bdt(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-line pt-2"><dt className="font-cond font-semibold uppercase tracking-widest">Total</dt><dd className="num-font text-lg text-zred">{bdt(total)}</dd></div>
            </dl>
            <p className="mt-1 text-[11px] text-neutral-500">Shipping calculated at checkout.</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <Link to="/cart" onClick={onClose} className="btn btn-ghost !py-3">View cart</Link>
              {validation.ok ? (
                <Link to={appliedCoupon ? `/checkout?coupon=${appliedCoupon.code}` : '/checkout'} onClick={onClose} className="btn btn-red !py-3">Checkout <ArrowRight size={15} /></Link>
              ) : (
                <button disabled className="btn btn-red !py-3 cursor-not-allowed opacity-50">Checkout</button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
