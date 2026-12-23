import { Star, StarHalf } from 'lucide-react'
import { cx } from '../lib/utils'

export default function RatingStars({ rating, className, size = 14 }: { rating: number; className?: string; size?: number }) {
  const full = Math.floor(rating)
  const half = rating - full >= 0.4
  return (
    <span className={cx('inline-flex items-center gap-0.5 text-amber-400', className)} aria-label={`${rating} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => {
        if (i < full) return <Star key={i} size={size} fill="currentColor" strokeWidth={0} />
        if (i === full && half) return <StarHalf key={i} size={size} fill="currentColor" strokeWidth={0} />
        return <Star key={i} size={size} className="text-neutral-600" fill="currentColor" strokeWidth={0} />
      })}
    </span>
  )
}
