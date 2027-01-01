import { useEffect, useState } from 'react'
import { Link } from '../lib/router'
import { X, ShoppingBag, Heart, ArrowRight, Minus, Plus, Zap } from 'lucide-react'
import { useStore } from '../lib/store'
import { bdt, cx, lineTotal, unitPrice, preDiscountUnitPrice, sizeStockLeft } from '../lib/utils'
import ProductVisual from './ProductVisual'
import RatingStars from './RatingStars'
import type { Product, Size, Version } from '../lib/types'

export default function QuickView({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { settings, addToCart, toggleWishlist, inWishlist, toast, products } = useStore()
  const [size, setSize] = useState<Size | undefined>(undefined)
  const [version, setVersion] = useState<Version>('fan')
  const [qty, setQty] = useState(1)

  // reset when the modal opens for a new product
  useEffect(() => {
    setSize(undefined); setVersion('fan'); setQty(1)
  }, [product?.id])

  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [onClose])

  if (!product) return null

  const isJersey = product.isJersey
  const price = unitPrice(product, size ?? 'M', version, settings)
  const total = lineTotal(product, size, version, qty, undefined, undefined, settings)
  const low = product.stock <= settings.lowStockThreshold
  const pct = product.discountPct ?? 0
  const listPrice = preDiscountUnitPrice(product, size ?? 'M', version, settings)
  const wished = inWishlist(product.id)

  const related = products.filter((p) => p.team === product.team && p.id !== product.id).slice(0, 3)

  const add = (goCart?: boolean) => {
    if (isJersey && !size) { toast('Please select a size first', 'warn'); return }
    const r = addToCart({ productId: product.id, size: (size ?? 'OS') as Size, version, qty })
    if (!r.ok) { toast(r.message ?? 'Could not add to cart', 'warn'); return }
    if (r.message) toast(r.message, 'warn')
    else toast(`${product.name}${size ? ` · ${size}` : ''} added to cart`)
    if (goCart) onClose()
  }

  return (
    <div className="fixed inset-0 z-[85] grid place-items-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="modal-in relative grid max-h-[90vh] w-full max-w-3xl overflow-y-auto border border-line bg-charcoal shadow-2xl md:grid-cols-[300px_1fr]">
        <button onClick={onClose} aria-label="Close quick view" className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center border border-line bg-charcoal/80 text-neutral-400 backdrop-blur transition-colors hover:text-white">
          <X size={16} />
        </button>

        {/* visual */}
        <div className="relative flex items-center justify-center border-b border-line bg-panel p-6 md:border-b-0 md:border-r">
          <ProductVisual product={product} className="h-64 w-full md:h-full" />
          {product.badge && (
            <span className={cx('chip absolute left-4 top-4', product.badge === 'LIMITED' ? 'bg-black text-white' : 'bg-zred text-white')}>{product.badge}</span>
          )}
        </div>

        {/* info */}
        <div className="flex flex-col p-6 max-md:p-5">
          <div className="flex items-center gap-2">
            <span className="chip bg-white/10 text-neutral-300">{product.league}</span>
            <span className="chip bg-zred/15 text-zred">{product.type}</span>
          </div>
          <h3 className="h-display mt-2.5 text-2xl">{product.name}</h3>
          <div className="mt-2 flex items-center gap-3 text-sm">
            <RatingStars rating={product.rating} size={13} />
            <span className="text-neutral-400">{product.rating.toFixed(1)}</span>
            <span className={cx('text-xs', low ? 'text-amber-400' : 'text-emerald-400')}>
              {low ? `Only ${product.stock} left` : `In stock · ${product.stock}`}
            </span>
          </div>
          <p className="mt-3 line-clamp-2 text-sm text-neutral-400">{product.desc}</p>

          {/* live price */}
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <span className="num-font text-3xl text-white">{bdt(price)}</span>
            {pct > 0 && (
              <>
                <span className="num-font pb-1 text-lg text-neutral-500 line-through">{bdt(listPrice)}</span>
                <span className="chip bg-emerald-500/15 text-emerald-400">-{pct}% sale</span>
              </>
            )}
            {(size === 'XXL' || size === 'XXXL') && (
              <span className="pb-1 text-xs text-zred">+ {bdt(size === 'XXL' ? settings.surchargeXXL : settings.surchargeXXXL)} {size} surcharge</span>
            )}
            {version === 'player' && <span className="pb-1 text-xs text-zred">+ {bdt(settings.playerUpcharge)} player version</span>}
          </div>

          {/* version */}
          {isJersey && (
            <div className="mt-4 flex gap-2">
              {(['fan', 'player'] as Version[]).map((v) => (
                <button
                  key={v}
                  onClick={() => setVersion(v)}
                  className={cx('chip border px-3 py-1.5 transition-all', version === v ? 'border-zred bg-zred/10 text-zred' : 'border-line text-neutral-400 hover:text-white')}
                >
                  {v === 'fan' ? 'Fan' : 'Player'} · {bdt(unitPrice(product, size ?? 'M', v, settings))}
                </button>
              ))}
            </div>
          )}

          {/* sizes */}
          {isJersey && (
            <div className="mt-4">
              <span className="font-cond text-xs font-semibold uppercase tracking-widest text-neutral-400">Size — price updates instantly</span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {product.sizes.map((s) => {
                  const left = sizeStockLeft(product, s)
                  const out = left !== null && left <= 0
                  return (
                    <button
                      key={s}
                      onClick={() => !out && setSize(s)}
                      disabled={out}
                      title={out ? `Size ${s} is out of stock` : left !== null ? `${left} pcs in ${s}` : undefined}
                      className={cx('relative h-10 w-12 border font-cond text-sm font-bold transition-all',
                        out ? 'cursor-not-allowed border-line/60 text-neutral-600 line-through opacity-50'
                          : size === s ? 'border-zred bg-zred text-white' : 'border-line text-neutral-300 hover:border-white/50 hover:text-white')}
                    >
                      {s}
                    {(s === 'XXL' || s === 'XXXL') && (
                      <span className={cx('absolute -top-2 -right-2 rounded-sm px-1 text-[9px] font-bold', size === s ? 'bg-white text-zred' : 'bg-zred text-white')}>
                        +{(s === 'XXL' ? settings.surchargeXXL : settings.surchargeXXXL)}
                      </span>
                    )}
                  </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* actions */}
          <div className="mt-5 flex items-stretch gap-2">
            <div className="flex items-stretch border border-line">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="w-9 hover:bg-panel" aria-label="Decrease"><Minus size={13} /></button>
              <span className="grid w-9 place-items-center num-font">{qty}</span>
              <button onClick={() => setQty(Math.min(10, qty + 1))} className="w-9 hover:bg-panel" aria-label="Increase"><Plus size={13} /></button>
            </div>
            <button onClick={() => add(false)} className="btn btn-red flex-1 !px-3"><ShoppingBag size={15} /> Add · {bdt(total)}</button>
            <button
              onClick={() => { toggleWishlist(product.id); toast(wished ? 'Removed from wishlist' : 'Saved to wishlist') }}
              aria-label="Add to wishlist"
              className={cx('grid w-12 place-items-center border transition-all', wished ? 'border-zred bg-zred text-white' : 'border-line text-neutral-300 hover:border-white/50')}
            >
              <Heart size={16} fill={wished ? 'currentColor' : 'none'} />
            </button>
          </div>

          {isJersey && (
            <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] text-neutral-500">
              <Zap size={11} className="text-zred" /> Want your name &amp; number printed? Customize on the full product page.
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 max-md:mt-5">
            <Link to={`/product/${product.slug}`} onClick={onClose} className="inline-flex items-center gap-1.5 font-cond text-xs font-semibold uppercase tracking-widest text-zred hover:text-white">
              Full details &amp; customization <ArrowRight size={13} />
            </Link>
            {related.length > 0 && (
              <span className="text-[11px] text-neutral-500">More {product.team}: {related.map((r) => r.type).join(' · ')}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
