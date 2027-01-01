import {  useEffect, useMemo, useRef, useState  } from 'react'
import { Link, NavLink, useLocation, useNavigate } from '../lib/router'
import {
  Search, ShoppingBag, Heart, User, Menu, X, Phone, LayoutDashboard,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { cx } from '../lib/utils'
import ProductVisual from './ProductVisual'
import MiniCart from './MiniCart'
import type { Product } from '../lib/types'

function useClubList() {
  const { products } = useStore()
  return useMemo(() => {
    const seen = new Map<string, Product>()
    for (const p of products) if (p.category === 'club' && !seen.has(p.team)) seen.set(p.team, p)
    return Array.from(seen.entries())
  }, [products])
}

/* ---------------- Announcement ticker ---------------- */
function AnnouncementBar() {
  const { banners } = useStore()
  const items = banners.filter((b) => b.slot === 'announcement' && b.active)
  if (!items.length) return null
  const row = (
    <>
      {items.map((b) => (
        <span key={b.id} className="mx-8 inline-flex items-center gap-3 font-cond text-[11px] font-semibold uppercase tracking-[0.22em] text-white/90 max-md:mx-4 max-md:text-[10px]">
          <span className="h-1.5 w-1.5 bg-zred pulse-dot" /> {b.title}
        </span>
      ))}
    </>
  )
  return (
    <div className="relative overflow-hidden border-b border-line bg-zred/0 bg-charcoal">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-charcoal to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-charcoal to-transparent" />
      <div className="ticker-track flex w-max items-center whitespace-nowrap py-2.5">
        {row}{row}{row}{row}
      </div>
    </div>
  )
}

/* ---------------- Mega menu panel ---------------- */
function MegaClubs() {
  const clubs = useClubList()
  return (
    <div className="invisible absolute left-1/2 top-full z-40 w-[720px] -translate-x-1/2 translate-y-2 opacity-0 transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 max-lg:hidden">
      <div className="border border-line bg-ink/95 p-6 shadow-2xl backdrop-blur-xl">
        <div className="mb-4 flex items-center justify-between">
          <span className="section-label">Shop by club</span>
          <Link to="/shop/club" className="text-xs font-semibold uppercase tracking-widest text-neutral-400 hover:text-zred">View all →</Link>
        </div>
        <div className="grid grid-cols-4 gap-3 max-md:grid-cols-3">
          {clubs.slice(0, 12).map(([team, p]) => (
            <Link key={team} to={`/shop/club?team=${encodeURIComponent(team)}`} className="group/i flex flex-col items-center gap-2 border border-transparent p-2.5 transition-all hover:border-line hover:bg-panel">
              <span className="block h-16 w-14 transition-transform group-hover/i:scale-110">
                <ProductVisual product={p} className="h-full w-full" />
              </span>
              <span className="text-center font-cond text-[10px] font-semibold uppercase leading-tight tracking-wider text-neutral-300 group-hover/i:text-white">{team}</span>
            </Link>
          ))}
        </div>
        <div className="mt-4 border-t border-line pt-3 text-[11px] text-neutral-500">
          Plus Man City, Inter, Milan, Juventus, Dortmund, Atlético & Tottenham — 20+ clubs in stock.
        </div>
      </div>
    </div>
  )
}

/* ---------------- Search overlay ---------------- */
function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { products } = useStore()
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 60)
    setQ('')
  }, [open])

  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return []
    return products.filter((p) => (p.name + ' ' + p.team + ' ' + p.league + ' ' + p.type + ' ' + p.desc).toLowerCase().includes(s)).slice(0, 8)
  }, [q, products])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[80] bg-ink/97 backdrop-blur-md">
      <div className="mx-auto max-w-4xl px-6 pt-20 max-md:pt-12">
        <div className="flex items-center justify-between">
          <span className="section-label">Search the store</span>
          <button onClick={onClose} className="grid h-10 w-10 place-items-center border border-line text-neutral-400 hover:text-white"><X size={18} /></button>
        </div>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results.length) { nav(`/shop?q=${encodeURIComponent(q)}`); onClose() }
            if (e.key === 'Escape') onClose()
          }}
          placeholder="Search kits, clubs, nations… e.g. Barcelona, Tigers, Argentina"
          className="mt-8 w-full border-b-2 border-line bg-transparent pb-4 font-cond text-3xl font-semibold uppercase tracking-wide text-white outline-none transition-colors placeholder:text-neutral-600 focus:border-zred max-md:text-xl"
        />
        {q && (
          <div className="mt-8 space-y-1.5">
            {results.length === 0 && <p className="py-6 text-neutral-500">No kits found for “{q}”. Try “Barcelona” or “Tigers”.</p>}
            {results.map((p) => (
              <button key={p.id} onClick={() => { nav(`/product/${p.slug}`); onClose() }} className="flex w-full items-center gap-4 border border-transparent p-2.5 text-left transition-all hover:border-line hover:bg-panel">
                <span className="h-14 w-12 shrink-0"><ProductVisual product={p} className="h-full w-full" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-cond text-sm font-semibold uppercase tracking-wide">{p.name}</span>
                  <span className="text-xs text-neutral-500">{p.team} · {p.league}</span>
                </span>
                <span className="num-font text-sm text-zred">৳{p.basePrice.toLocaleString('en-IN')}</span>
              </button>
            ))}
            {results.length > 0 && (
              <button onClick={() => { nav(`/shop?q=${encodeURIComponent(q)}`); onClose() }} className="mt-3 w-full btn btn-ghost !py-2.5">
                See all results for “{q}”
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------------- Main header ---------------- */

export default function Header() {
  const { cartCount, wishlist, session, navLinks } = useStore()
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  /* Phase 2 — mini-cart flyout state */
  const [bagOpen, setBagOpen] = useState(false)
  const bagRef = useRef<HTMLDivElement>(null)
  const location = useLocation()

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', fn, { passive: true })
    return () => window.removeEventListener('scroll', fn)
  }, [])

  /* close the flyout whenever the route changes (covers browser back too) */
  useEffect(() => { setBagOpen(false) }, [location.pathname])

  /* close on outside click */
  useEffect(() => {
    if (!bagOpen) return
    const fn = (e: MouseEvent) => {
      if (bagRef.current && !bagRef.current.contains(e.target as Node)) setBagOpen(false)
    }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [bagOpen])

  /* dynamic navigation (Phase 3) — admin-managed links from Banners & Homepage */
  const NAV = navLinks.filter((l) => l.active).map((l) => ({ to: l.to, label: l.label, mega: l.to === '/shop/club' }))

  return (
    <>
      <header className={cx('sticky top-0 z-50 border-b border-line bg-ink/90 backdrop-blur-xl transition-shadow', scrolled && 'shadow-[0_10px_40px_-18px_rgba(0,0,0,0.9)]')}>
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 md:px-6 lg:gap-6">
          <button className="grid h-9 w-9 place-items-center border border-line lg:hidden lg:h-10 lg:w-10" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>

          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center bg-zred font-display text-lg leading-none">Z2</span>
            <span className="leading-none">
              <span className="block font-display text-[17px] tracking-wide">ZERO TWO</span>
              <span className="block font-cond text-[9px] font-semibold uppercase tracking-[0.42em] text-zred">Shop · BD</span>
            </span>
          </Link>

          <nav className="ml-4 hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <div key={item.to} className="group relative">
                <NavLink
                  to={item.to}
                  className={({ isActive }) => cx(
                    'flex items-center gap-1 px-4 py-2 font-cond text-[13px] font-semibold uppercase tracking-[0.14em] transition-colors hover:text-white',
                    isActive ? 'text-zred' : 'text-neutral-300',
                  )}
                >
                  {item.label}
                </NavLink>
                <span className="absolute inset-x-4 bottom-0.5 h-0.5 origin-left scale-x-0 bg-zred transition-transform duration-300 group-hover:scale-x-100" />
                {item.mega && <MegaClubs />}
              </div>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <button onClick={() => setSearchOpen(true)} className="grid h-9 w-9 place-items-center text-neutral-300 transition-colors hover:text-zred lg:h-10 lg:w-10" aria-label="Search">
              <Search size={19} />
            </button>
            <Link to="/wishlist" className="relative grid h-9 w-9 place-items-center text-neutral-300 transition-colors hover:text-zred lg:h-10 lg:w-10" aria-label="Wishlist">
              <Heart size={19} />
              {wishlist.length > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-zred px-1 text-[10px] font-bold">{wishlist.length}</span>}
            </Link>
            <Link to={session ? (session.role === 'admin' ? '/admin' : '/account') : '/login'} className="grid h-9 w-9 place-items-center text-neutral-300 transition-colors hover:text-zred lg:h-10 lg:w-10" aria-label="Account">
              <User size={19} />
            </Link>
            {/* Phase 2 — the bag icon opens a mini-cart flyout instead of forcing a /cart visit */}
            <div className="relative" ref={bagRef}>
              <button
                onClick={() => setBagOpen((v) => !v)}
                className="relative grid h-9 w-9 place-items-center text-neutral-300 transition-colors hover:text-zred lg:h-10 lg:w-10"
                aria-label={`Cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}
                aria-expanded={bagOpen}
                aria-haspopup="dialog"
              >
                <ShoppingBag size={19} className={cx(bagOpen && 'text-zred')} />
                {cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-zred px-1 text-[10px] font-bold">{cartCount}</span>}
              </button>
              <MiniCart open={bagOpen} onClose={() => setBagOpen(false)} />
            </div>
          </div>
        </div>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* mobile drawer */}
      <div className={cx('fixed inset-0 z-[70] transition-all lg:hidden', mobileOpen ? 'visible' : 'invisible')}>
        <div className={cx('absolute inset-0 bg-black/70 transition-opacity', mobileOpen ? 'opacity-100' : 'opacity-0')} onClick={() => setMobileOpen(false)} />
        <aside className={cx('absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-ink transition-transform duration-300', mobileOpen ? 'translate-x-0' : '-translate-x-full')}>
          <div className="flex items-center justify-between border-b border-line p-4">
            <span className="font-display text-lg">ZERO TWO</span>
            <button onClick={() => setMobileOpen(false)} className="grid h-10 w-10 place-items-center border border-line"><X size={18} /></button>
          </div>
          <nav className="flex-1 overflow-y-auto p-4">
            {[...NAV, { to: '/shop', label: 'All Products' }, { to: '/wishlist', label: 'Wishlist' }].map((item) => (
              <Link key={item.to + item.label} to={item.to} onClick={() => setMobileOpen(false)} className="flex items-center justify-between border-b border-line py-3.5 font-cond text-base font-semibold uppercase tracking-wider text-neutral-200 hover:text-zred">
                {item.label} <span className="text-zred">→</span>
              </Link>
            ))}
            <Link to="/about" onClick={() => setMobileOpen(false)} className="flex items-center justify-between border-b border-line py-3.5 font-cond text-base font-semibold uppercase tracking-wider text-neutral-200 hover:text-zred">About <span className="text-zred">→</span></Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="flex items-center justify-between border-b border-line py-3.5 font-cond text-base font-semibold uppercase tracking-wider text-neutral-200 hover:text-zred">Contact <span className="text-zred">→</span></Link>
            <Link to="/faq" onClick={() => setMobileOpen(false)} className="flex items-center justify-between border-b border-line py-3.5 font-cond text-base font-semibold uppercase tracking-wider text-neutral-200 hover:text-zred">FAQ <span className="text-zred">→</span></Link>
          </nav>
          <div className="border-t border-line p-4">
            {session ? (
              <>
                <Link to="/account" onClick={() => setMobileOpen(false)} className="btn btn-red w-full"><User size={15} /> {session.name.split(' ')[0]}'s Account</Link>
                {session.role === 'admin' && <Link to="/admin" onClick={() => setMobileOpen(false)} className="btn btn-dark mt-2 w-full"><LayoutDashboard size={15} /> Admin Panel</Link>}
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn btn-red w-full">Sign In</Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn btn-ghost mt-2 w-full">Create Account</Link>
              </>
            )}
            <div className="mt-4 flex items-center gap-2 text-xs text-neutral-500"><Phone size={13} /> +880 1700-000000 · 9AM–10PM</div>
          </div>
        </aside>
      </div>
    </>
  )
}

export { AnnouncementBar }
