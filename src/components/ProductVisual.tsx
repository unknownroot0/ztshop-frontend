import type { Product } from '../lib/types'
import JerseySVG from './JerseySVG'
import AccessorySVG from './AccessorySVG'

export default function ProductVisual({ product, view = 'front', name, number, className }: {
  product: Product
  view?: 'front' | 'back' | 'fabric' | 'collar'
  name?: string
  number?: string
  className?: string
}) {
  if (product.isJersey) return <JerseySVG product={product} view={view} name={name} number={number} className={className} />
  return <AccessorySVG product={product} className={className} />
}
