import { Link } from 'react-router-dom'
import { useStore } from '../../lib/store'
import ProductVisual from '../../components/ProductVisual'
import RatingStars from '../../components/RatingStars'
import { bdt } from '../../lib/utils'

export default function AccountWishlist() {
  const { wishlist, products, toggleWishlist, settings } = useStore()
  const items = products.filter((p) => wishlist.includes(p.id))

  return (
    <div className="space-y-5">
      <h2 className="font-display text-xl">WISHLIST</h2>
      {items.length === 0 ? (
        <p className="card p-8 text-center text-sm text-neutral-500">
          Nothing saved yet. <Link to="/shop" className="text-zred">Browse kits →</Link>
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((p) => (
            <div key={p.id} className="card flex items-center gap-4 p-4">
              <Link to={`/product/${p.slug}`} className="block h-24 w-20 shrink-0 overflow-hidden bg-charcoal">
                <ProductVisual product={p} className="h-full w-full" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link to={`/product/${p.slug}`} className="block truncate font-cond text-sm font-semibold uppercase tracking-wide hover:text-zred">{p.name}</Link>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-neutral-400"><RatingStars rating={p.rating} size={10} /> {p.rating.toFixed(1)}</div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className="num-font">{bdt(p.basePrice)}</span>
                  <button onClick={() => toggleWishlist(p.id)} className="text-xs text-neutral-500 hover:text-zred">remove</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="text-xs text-neutral-600">Tip: sizes S–XL are base price; XXL/XXXL add ৳{settings.surchargeXXL} each.</p>
    </div>
  )
}
