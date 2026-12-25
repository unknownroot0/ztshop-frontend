import type { Product } from '../lib/types'
import JerseySVG from './JerseySVG'
import AccessorySVG from './AccessorySVG'

export default function ProductVisual({ product, view = 'front', name, number, className, forceStudio = false }: {
  product: Product
  view?: 'front' | 'back' | 'fabric' | 'collar'
  name?: string
  number?: string
  className?: string
  /** Skip the uploaded cover image and render the studio kit (PDP studio views). */
  forceStudio?: boolean
}) {
  // Uploaded photos take priority in the default (front) view — cards, related
  // grids and gallery "Photo" tabs show the admin's real images; explicit
  // back/fabric/collar views always render the studio kit.
  const cover = !forceStudio && view === 'front' ? product.images?.[0] : undefined
  if (cover) return <img src={cover} alt={product.name} className={className} />
  if (product.isJersey) return <JerseySVG product={product} view={view} name={name} number={number} className={className} />
  return <AccessorySVG product={product} className={className} />
}
