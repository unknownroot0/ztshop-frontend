/**
 * dump-demo-catalog.mts — generates the server-side demo catalog rows for
 * App\Support\DemoCatalog directly from the REAL client seeds
 * (resources/js/lib/data.ts), so seeder/reset parity with the storefront's
 * demo dataset is mechanical, not hand-transcribed.
 *
 * Run from the app root:  node scripts/dump-demo-catalog.mts
 */
import { PRODUCTS } from '../resources/js/lib/data.ts'

const rows = PRODUCTS.map((p) => ({
  slug: p.slug,
  name: p.name,
  team: p.team,
  kind: p.category,
  league: p.league,
  type: p.type,
  kit: p.kit,
  badge: p.badge ?? null,
  featured: p.featured ?? false,
  trending: p.trending ?? false,
  rating: p.rating,
  reviews_count: p.reviews,
  stock: p.stock,
  description: p.desc,
  season: p.season ?? null,
  discount_pct: p.discountPct ?? 0,
  base_price: p.basePrice,
  is_jersey: p.isJersey,
  sizes: p.sizes,
}))

// PHP literal style with JSON for nested arrays
const php = (v) => {
  if (v === null) return 'null'
  if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
  if (typeof v === 'number') return String(v)
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  if (Array.isArray(v)) return '[' + v.map(php).join(', ') + ']'
  const body = Object.entries(v).map(([k, val]) => `'${k}' => ${php(val)}`).join(', ')
  return '[' + body + ']'
}

const lines = rows.map((r) => '            ' + php(r) + ',')
console.log(lines.join('\n'))
console.error(`// ${rows.length} products`)
