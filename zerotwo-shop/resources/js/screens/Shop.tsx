import {  useMemo, useState, useEffect, useRef  } from 'react'
import { Link, useParams, useSearchParams } from '../lib/router'
import { SlidersHorizontal, X, ChevronRight } from 'lucide-react'
import { useStore } from '../lib/store'
import { CATEGORIES } from '../lib/data'
import { cx, SIZE_ORDER } from '../lib/utils'
import ProductCard from '../components/ProductCard'
import type { Category, Size } from '../lib/types'

const PER_PAGE = 12
const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'price-asc', label: 'Price: Low → High' },
  { id: 'price-desc', label: 'Price: High → Low' },
  { id: 'rating', label: 'Top Rated' },
  { id: 'name', label: 'Name A–Z' },
  { id: 'newest', label: 'New Arrivals' },
]

export default function Shop() {
  const { category } = useParams()
  const [sp, setSp] = useSearchParams()
  const { products } = useStore()

  const q = sp.get('q') ?? ''
  const team = sp.get('team') ?? ''
  const size = sp.get('size') ?? ''
  const badge = sp.get('badge') ?? ''
  const inStock = sp.get('stock') === '1'
  const onSale = sp.get('sale') === '1'
  const sort = sp.get('sort') ?? 'featured'
  const page = parseInt(sp.get('page') ?? '1', 10)
  const maxPrice = parseInt(sp.get('max') ?? '5500', 10)

  const [mobileFilters, setMobileFilters] = useState(false)
  const [localQ, setLocalQ] = useState(q)
  /* live search-as-you-type (§ Phase 3 search & filtering) */
  useEffect(() => {
    const t = setTimeout(() => { if (localQ !== q) setParam('q', localQ || null) }, 350)
    return () => clearTimeout(t)
  }, [localQ])
  useEffect(() => setLocalQ(q), [q])

  /* Phase 1 — reset the viewport when the result set changes (page, size, team,
     sort, price…). SiteLayout's ScrollToTop only fires on pathname changes, so
     same-page query updates would otherwise leave the user stuck mid-grid. */
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return }
    window.scrollTo({ top: 0 })
  }, [sp])

  const cat = (category as Category | undefined)
  const catInfo = CATEGORIES.find((c) => c.id === cat)

  const teams = useMemo(() => {
    const pool = products.filter((p) => (!cat || p.category === cat))
    return Array.from(new Set(pool.map((p) => p.team))).sort()
  }, [products, cat])

  const filtered = useMemo(() => {
    let list = products.filter((p) => (!cat || p.category === cat))
    const s = q.trim().toLowerCase()
    if (s) list = list.filter((p) => (p.name + ' ' + p.team + ' ' + p.league + ' ' + p.type + ' ' + p.desc).toLowerCase().includes(s))
    if (team) list = list.filter((p) => p.team === team)
    if (size) list = list.filter((p) => p.isJersey && p.sizes.includes(size as Size))
    if (badge) list = list.filter((p) => p.badge === badge)
    if (inStock) list = list.filter((p) => p.stock > 0)
    if (onSale) list = list.filter((p) => (p.discountPct ?? 0) > 0)
    list = list.filter((p) => p.basePrice <= maxPrice + 1)
    switch (sort) {
      case 'price-asc': list.sort((a, b) => a.basePrice - b.basePrice); break
      case 'price-desc': list.sort((a, b) => b.basePrice - a.basePrice); break
      case 'rating': list.sort((a, b) => b.rating - a.rating); break
      case 'name': list.sort((a, b) => a.name.localeCompare(b.name)); break
      case 'newest': list.sort((a, b) => (b.badge === 'NEW' ? 1 : 0) - (a.badge === 'NEW' ? 1 : 0)); break
      default: list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
    }
    return list
  }, [products, cat, q, team, size, badge, inStock, onSale, sort, maxPrice])

  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const safePage = Math.min(page, pages)
  const slice = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE)

  const setParam = (key: string, val: string | null) => {
    const next = new URLSearchParams(sp)
    if (val === null || val === '') next.delete(key)
    else next.set(key, val)
    if (key !== 'page') next.delete('page')
    setSp(next)
  }

  const activeFilters = [
    q && { k: 'q', label: `“${q}”` },
    team && { k: 'team', label: team },
    size && { k: 'size', label: `Size ${size}` },
    badge && { k: 'badge', label: badge },
    inStock && { k: 'stock', label: 'In stock' },
    onSale && { k: 'sale', label: 'On sale' },
    maxPrice < 5500 && { k: 'max', label: `≤ ৳${maxPrice.toLocaleString('en-IN')}` },
  ].filter(Boolean) as { k: string; label: string }[]

  const FilterPanel = () => (
    <div className="space-y-7">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="font-cond text-sm font-semibold uppercase tracking-widest">Search</h3>
          {q && <button onClick={() => setParam('q', null)} className="text-xs text-zred">Clear</button>}
        </div>
        <input
          value={localQ}
          onChange={(e) => setLocalQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && setParam('q', localQ)}
          placeholder="Live search — type to filter…"
          className="field mt-3"
        />
      </div>
      <div>
        <h3 className="font-cond text-sm font-semibold uppercase tracking-widest">Badge</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {['NEW', 'BESTSELLER', 'LIMITED', 'HOT'].map((b) => (
            <button
              key={b}
              onClick={() => setParam('badge', b === badge ? null : b)}
              className={cx('chip border', b === badge ? 'border-zred bg-zred text-white' : 'border-line text-neutral-400 hover:text-white')}
            >
              {b}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <button
          onClick={() => setParam('stock', inStock ? null : '1')}
          className={cx('flex w-full items-center gap-3 px-2 py-1.5 text-sm transition-colors', inStock ? 'bg-zred/15 text-zred' : 'text-neutral-400 hover:text-white')}
        >
          <span className={cx('grid h-4 w-4 place-items-center border', inStock ? 'border-zred bg-zred text-white' : 'border-line')}>{inStock && '✓'}</span>
          In stock only
        </button>
        <button
          onClick={() => setParam('sale', onSale ? null : '1')}
          className={cx('flex w-full items-center gap-3 px-2 py-1.5 text-sm transition-colors', onSale ? 'bg-zred/15 text-zred' : 'text-neutral-400 hover:text-white')}
        >
          <span className={cx('grid h-4 w-4 place-items-center border', onSale ? 'border-zred bg-zred text-white' : 'border-line')}>{onSale && '✓'}</span>
          On sale only
        </button>
      </div>
      <div>
        <h3 className="font-cond text-sm font-semibold uppercase tracking-widest">Team</h3>
        <div className="mt-3 max-h-56 space-y-1 overflow-y-auto pr-1">
          <button
            onClick={() => setParam('team', null)}
            className={cx('block w-full text-left px-2 py-1.5 text-sm transition-colors', !team ? 'bg-zred/15 text-zred' : 'text-neutral-400 hover:text-white')}
          >
            All teams
          </button>
          {teams.map((t) => (
            <button
              key={t}
              onClick={() => setParam('team', t === team ? null : t)}
              className={cx('block w-full text-left px-2 py-1.5 text-sm transition-colors', t === team ? 'bg-zred/15 text-zred' : 'text-neutral-400 hover:text-white')}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="font-cond text-sm font-semibold uppercase tracking-widest">Size</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {SIZE_ORDER.map((s) => (
            <button
              key={s}
              onClick={() => setParam('size', s === size ? null : s)}
              className={cx('h-9 w-11 border font-cond text-xs font-semibold transition-all',
                s === size ? 'border-zred bg-zred text-white' : 'border-line text-neutral-400 hover:border-white/40 hover:text-white')}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="font-cond text-sm font-semibold uppercase tracking-widest">Max price</h3>
        <input
          type="range" min={1290} max={5500} step={100} value={maxPrice}
          onChange={(e) => setParam('max', e.target.value === '5500' ? null : e.target.value)}
          className="mt-4 w-full accent-[#e5152c]"
        />
        <div className="mt-2 flex justify-between text-xs text-neutral-500">
          <span>৳1,290</span><span className="text-zred font-semibold">up to ৳{maxPrice.toLocaleString('en-IN')}</span>
        </div>
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-12">
      {/* breadcrumb + heading */}
      <nav className="flex items-center gap-1.5 text-xs text-neutral-500">
        <Link to="/" className="hover:text-zred">Home</Link>
        <ChevronRight size={12} />
        <Link to="/shop" className="hover:text-zred">Shop</Link>
        {catInfo && (<><ChevronRight size={12} /><span className="text-neutral-300">{catInfo.name}</span></>)}
      </nav>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h-display text-4xl md:text-5xl">{catInfo?.name ?? q ? (catInfo ? catInfo.name : 'All Products') : 'All Products'}</h1>
          <p className="mt-2 text-sm text-neutral-400">{catInfo?.tagline ?? 'Every kit in the ZeroTwo locker.'} · <span className="text-zred font-semibold">{filtered.length} results</span></p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setMobileFilters(true)} className="btn btn-dark !px-4 !py-2.5 lg:hidden"><SlidersHorizontal size={15} /> Filters</button>
          <select value={sort} onChange={(e) => setParam('sort', e.target.value)} className="field !w-auto !py-2.5 text-sm">
            {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {/* active filter chips */}
      {activeFilters.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeFilters.map((f) => (
            <button key={f.k} onClick={() => setParam(f.k, null)} className="chip bg-zred/15 text-zred hover:bg-zred/25">
              {f.label} <X size={12} />
            </button>
          ))}
          <button onClick={() => setSp(new URLSearchParams())} className="text-xs text-neutral-500 underline hover:text-white">Reset all</button>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[240px_1fr]">
        {/* sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 card p-5">
            <FilterPanel />
          </div>
        </aside>

        {/* grid */}
        <div>
          {slice.length === 0 ? (
            <div className="card flex flex-col items-center p-14 text-center">
              <span className="num-font text-5xl text-zred/40">404</span>
              <p className="mt-3 font-cond text-lg font-semibold uppercase tracking-wider">No kits match your filters</p>
              <p className="mt-1 text-sm text-neutral-500">Try clearing a filter or searching a different team.</p>
              <button onClick={() => setSp(new URLSearchParams())} className="btn btn-red mt-6">Reset filters</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
              {slice.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}

          {/* pagination */}
          {pages > 1 && (
            <div className="mt-12 flex items-center justify-center gap-2">
              <button
                disabled={safePage === 1}
                onClick={() => setParam('page', String(safePage - 1))}
                className="btn btn-dark !px-4 !py-2.5"
              >Prev</button>
              {Array.from({ length: pages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setParam('page', String(i + 1))}
                  className={cx('h-10 w-10 font-cond text-sm font-semibold transition-all',
                    i + 1 === safePage ? 'bg-zred text-white' : 'border border-line text-neutral-400 hover:border-white/40 hover:text-white')}
                >
                  {i + 1}
                </button>
              ))}
              <button
                disabled={safePage === pages}
                onClick={() => setParam('page', String(safePage + 1))}
                className="btn btn-dark !px-4 !py-2.5"
              >Next</button>
            </div>
          )}
        </div>
      </div>

      {/* mobile filter drawer */}
      <div className={cx('fixed inset-0 z-[70] transition-all lg:hidden', mobileFilters ? 'visible' : 'invisible')}>
        <div className={cx('absolute inset-0 bg-black/70 transition-opacity', mobileFilters ? 'opacity-100' : 'opacity-0')} onClick={() => setMobileFilters(false)} />
        <aside className={cx('absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-ink transition-transform duration-300', mobileFilters ? 'translate-x-0' : '-translate-x-full')}>
          <div className="flex items-center justify-between border-b border-line p-4">
            <span className="font-display text-lg">FILTERS</span>
            <button onClick={() => setMobileFilters(false)} className="grid h-10 w-10 place-items-center border border-line"><X size={18} /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-5"><FilterPanel /></div>
          <div className="border-t border-line p-4">
            <button onClick={() => setMobileFilters(false)} className="btn btn-red w-full">Show {filtered.length} results</button>
          </div>
        </aside>
      </div>
    </div>
  )
}
