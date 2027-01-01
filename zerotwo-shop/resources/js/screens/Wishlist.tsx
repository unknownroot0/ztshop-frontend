import { Link } from '../lib/router'
import { Heart, ShoppingBag, ArrowRight } from 'lucide-react'
import { useStore } from '../lib/store'
import { bdt } from '../lib/utils'
import ProductVisual from '../components/ProductVisual'
import RatingStars from '../components/RatingStars'

export default function Wishlist() {
  const { wishlist, products, toggleWishlist, addToCart, toast, settings } = useStore()
  const items = products.filter((p) => wishlist.includes(p.id))

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <Heart size={56} className="mx-auto text-zred/50" />
        <h1 className="h-display mt-6 text-4xl">Wishlist is empty</h1>
        <p className="mt-3 text-neutral-400">Tap the heart on any kit to save it for later.</p>
        <Link to="/shop" className="btn btn-red mt-8">Discover kits</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-12">
      <h1 className="h-display text-4xl md:text-5xl">My <span className="text-zred">Wishlist</span></h1>
      <p className="mt-2 text-sm text-neutral-400">{items.length} saved kit(s)</p>

      <div className="mt-8 space-y-4">
        {items.map((p) => (
          <div key={p.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
            <Link to={`/product/${p.slug}`} className="block h-28 w-24 shrink-0 overflow-hidden bg-charcoal">
              <ProductVisual product={p} className="h-full w-full" />
            </Link>
            <div className="min-w-0 flex-1">
              <span className="chip bg-white/10 text-neutral-400">{p.team}</span>
              <Link to={`/product/${p.slug}`} className="mt-1 block font-cond font-semibold uppercase tracking-wide hover:text-zred">{p.name}</Link>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-neutral-400">
                <RatingStars rating={p.rating} size={11} /> {p.rating.toFixed(1)} · {p.stock > settings.lowStockThreshold ? 'In stock' : 'Low stock'}
              </div>
            </div>
            <span className="num-font text-xl">{bdt(p.basePrice)}</span>
            <div className="flex gap-2">
              <button
                onClick={() => { const r = addToCart({ productId: p.id, size: p.isJersey ? 'M' : 'OS', version: 'fan', qty: 1 }); if (!r.ok) toast(r.message ?? 'Could not add to cart', 'warn'); else if (r.message) toast(r.message, 'warn'); else toast('Added to cart — size M (edit in cart)') }}
                className="btn btn-red !px-4 !py-2.5"><ShoppingBag size={15} /> Add M</button>
              <Link to={`/product/${p.slug}`} className="btn btn-ghost !px-4 !py-2.5">Details <ArrowRight size={13} /></Link>
              <button onClick={() => { toggleWishlist(p.id); toast('Removed from wishlist') }} className="btn btn-dark !px-3 !py-2.5" aria-label="Remove">×</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
