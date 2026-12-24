import { Link } from '../../lib/router'
import { useStore } from '../../lib/store'
import RatingStars from '../../components/RatingStars'
import { formatDate } from '../../lib/utils'

export default function AccountReviews() {
  const { session, reviews, products } = useStore()
  const mine = reviews.filter((r) => r.name === session!.name || (!r.verified && r.name === 'Anonymous' && false))
  const display = reviews.filter((r) => r.name === session!.name)
  void mine

  return (
    <div className="space-y-5">
      <h2 className="font-display text-xl">MY REVIEWS</h2>
      {display.length === 0 ? (
        <p className="card p-8 text-center text-sm text-neutral-500">
          You have not written any reviews yet. Reviews you post on product pages appear here.
        </p>
      ) : (
        <div className="space-y-4">
          {display.map((r) => {
            const p = products.find((x) => x.id === r.productId)
            return (
              <div key={r.id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Link to={`/product/${p?.slug ?? ''}`} className="font-cond font-semibold uppercase tracking-wide hover:text-zred">{p?.name ?? 'Deleted product'}</Link>
                  <span className="text-xs text-neutral-500">{formatDate(r.date)}</span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <RatingStars rating={r.rating} size={13} />
                  <span className="font-cond text-sm font-semibold">{r.title}</span>
                </div>
                <p className="mt-2 text-sm text-neutral-400">{r.body}</p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
