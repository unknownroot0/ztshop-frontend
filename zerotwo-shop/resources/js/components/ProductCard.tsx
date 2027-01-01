import { useState } from 'react'
import { Link } from '../lib/router'
import { Heart, Eye } from 'lucide-react'
import type { Product } from '../lib/types'
import { useStore } from '../lib/store'
import { bdt, cx, discountedBase } from '../lib/utils'
import ProductVisual from './ProductVisual'
import RatingStars from './RatingStars'
import QuickView from './QuickView'

export const Badge = ({ badge }: { badge?: string }) => {
  if (!badge) return null
  const styles: Record<string, string> = {
    NEW: 'bg-white text-ink',
    HOT: 'bg-zred text-white',
    BESTSELLER: 'bg-zred text-white',
    LIMITED: 'bg-black text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.25)]',
  }
  return <span className={cx('chip absolute top-3 left-3 z-10', styles[badge])}>{badge}</span>
}

export default function ProductCard({ product, compact }: { product: Product; compact?: boolean }) {
  const { inWishlist, toggleWishlist, toast, settings } = useStore()
  const wished = inWishlist(product.id)
  const [quick, setQuick] = useState(false)
  const low = product.stock <= settings.lowStockThreshold
  const pct = product.discountPct ?? 0
  const upTo = pct > 0
    ? Math.round((product.basePrice + settings.surchargeXXXL) * (1 - pct / 100))
    : product.basePrice + settings.surchargeXXXL

  return (
    <div className="group relative min-w-0">
      <Link to={`/product/${product.slug}`} className="block relative overflow-hidden bg-charcoal border border-line transition-colors group-hover:border-white/20">
        <Badge badge={product.badge} />
        <div className={cx('relative flex items-center justify-center overflow-hidden', compact ? 'aspect-[4/3]' : 'aspect-[5/6]')}>
          <ProductVisual
            product={product}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:-rotate-1"
          />
        </div>
        {product.badge === 'LIMITED' && !low && (
          <span className="absolute top-3 right-3 chip bg-white/10 text-white backdrop-blur-sm">Stock {product.stock}</span>
        )}
      </Link>
      {low && (
        <span className="pointer-events-none absolute right-3 top-3 z-10 chip bg-amber-400 text-ink shadow-lg">
          Only {product.stock} left
        </span>
      )}
      {/* hover action bar: quick view + view kit */}
      <div className="absolute inset-x-0 bottom-0 z-10 grid grid-cols-2 translate-y-full transition-transform duration-300 ease-out group-hover:translate-y-0 max-md:translate-y-0">
        <button
          onClick={(e) => { e.preventDefault(); setQuick(true) }}
          className="flex items-center justify-center gap-1.5 bg-charcoal/95 py-2.5 font-cond text-xs font-semibold uppercase tracking-widest text-white backdrop-blur transition-colors hover:bg-panel2"
        >
          <Eye size={13} /> Quick view
        </button>
        <Link
          to={`/product/${product.slug}`}
          className="flex items-center justify-center gap-1.5 bg-zred py-2.5 font-cond text-xs font-semibold uppercase tracking-widest text-white transition-colors hover:bg-zred-dark"
        >
          View kit
        </Link>
      </div>
      <button
        aria-label="Add to wishlist"
        onClick={(e) => {
          e.preventDefault()
          toggleWishlist(product.id)
          toast(wished ? 'Removed from wishlist' : 'Saved to wishlist')
        }}
        className={cx(
          'absolute top-3 right-3 z-10 grid h-9 w-9 place-items-center rounded-full backdrop-blur transition-all',
          wished ? 'bg-zred text-white' : 'bg-black/55 text-white opacity-0 group-hover:opacity-100 max-md:opacity-100 hover:bg-zred',
          low && 'top-12',
        )}
      >
        <Heart size={16} fill={wished ? 'currentColor' : 'none'} />
      </button>
      <div className="pt-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-cond text-[10px] uppercase tracking-[0.25em] text-neutral-400">{product.team}</span>
          <span className="inline-flex items-center gap-1.5 text-xs text-neutral-400">
            <RatingStars rating={product.rating} size={11} /> {product.rating.toFixed(1)}
          </span>
        </div>
        <Link to={`/product/${product.slug}`} className="mt-1 block font-cond text-[15px] font-semibold uppercase leading-snug tracking-wide hover:text-zred">
          {product.name}
        </Link>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
          <span className="num-font text-lg text-white">{bdt(discountedBase(product))}</span>
          {pct > 0 && (
            <>
              <span className="num-font text-xs text-neutral-500 line-through">{bdt(product.basePrice)}</span>
              <span className="chip bg-emerald-500/15 text-emerald-400">-{pct}%</span>
            </>
          )}
          {product.isJersey && <span className="text-[11px] text-neutral-500">base · up to {bdt(upTo)} (XXXL)</span>}
        </div>
      </div>
      {quick && <QuickView product={product} onClose={() => setQuick(false)} />}
    </div>
  )
}
