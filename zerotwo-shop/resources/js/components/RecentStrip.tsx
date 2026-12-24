import { useStore } from '../lib/store'
import { useReveal } from '../hooks/useReveal'
import ProductCard from './ProductCard'

/** "Recently viewed" strip — renders nothing until the visitor has browsed some kits. */
export default function RecentStrip({ excludeId, title = 'Pick Up Where You Left Off' }: { excludeId?: string; title?: string }) {
  const { recent, products } = useStore()
  const items = recent
    .filter((id) => id !== excludeId)
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4)
  const ref = useReveal<HTMLElement>()

  if (items.length === 0) return null

  return (
    <section ref={ref} className="mx-auto max-w-7xl px-4 py-14 md:px-6">
      <div className="reveal">
        <span className="section-label">Recently viewed</span>
        <h2 className="h-display mt-3 text-3xl md:text-5xl">{title.split(' ').slice(0, -1).join(' ')} <span className="text-zred">{title.split(' ').slice(-1)}</span></h2>
      </div>
      <div className="reveal mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
        {items.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  )
}
