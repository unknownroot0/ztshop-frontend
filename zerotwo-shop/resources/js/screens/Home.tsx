import React, {  useMemo, useState  } from 'react'
import { Link } from '../lib/router'
import { ArrowRight, Trophy, Shield, Sparkles, ChevronLeft, ChevronRight, Quote, Printer, Truck, BadgeCheck, Zap } from 'lucide-react'
import { useStore } from '../lib/store'
import { TESTIMONIALS } from '../lib/data'
import { cx } from '../lib/utils'
import { useReveal } from '../hooks/useReveal'
import { useCountdown } from '../hooks/useCountdown'
import ProductCard from '../components/ProductCard'
import ProductVisual from '../components/ProductVisual'
import RecentStrip from '../components/RecentStrip'
import RatingStars from '../components/RatingStars'

/* ================= HERO ================= */
function Hero({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0">
        <img src="/img/hero.jpg" alt="Football campaign" className="h-full w-full object-cover object-[70%_center]" />
        <div className="absolute inset-0 hero-vignette" />
      </div>
      <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-20 md:px-6 md:pb-36 md:pt-28 lg:min-h-[86vh] lg:pt-36">
        <div className="max-w-2xl">
          <p className="hero-line section-label" style={{ animationDelay: '0.05s' }}>New Season 25/26 · Official-style kits</p>
          <h1 className="hero-line h-display mt-5 text-[15vw] leading-[0.92] sm:text-6xl md:text-7xl xl:text-[92px]" style={{ animationDelay: '0.15s' }}>
            {title.split(' ').map((w, i) => (
              <span key={i} className={cx('block', i % 2 === 1 && 'text-zred')}>{w}</span>
            ))}
          </h1>
          <p className="hero-line mt-6 max-w-lg text-base leading-relaxed text-neutral-300 md:text-lg" style={{ animationDelay: '0.3s' }}>
            {subtitle}
          </p>
          <div className="hero-line mt-9 flex flex-wrap gap-3" style={{ animationDelay: '0.42s' }}>
            <Link to="/shop/club" className="btn btn-red !px-8 !py-4">Shop Club Kits <ArrowRight size={16} /></Link>
            <Link to="/shop/cricket" className="btn btn-ghost !px-8 !py-4">World Cup Cricket</Link>
          </div>
          <div className="hero-line mt-14 grid max-w-md grid-cols-3 gap-6 border-t border-white/10 pt-6" style={{ animationDelay: '0.55s' }}>
            {[['56+', 'Kits in stock'], ['24h', 'Custom printing'], ['4.9★', 'Buyer rating']].map(([v, l]) => (
              <div key={l}>
                <div className="num-font text-3xl text-white">{v}</div>
                <div className="mt-1 font-cond text-[10px] uppercase tracking-[0.25em] text-neutral-400">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* bottom ticker strip */}
      <div className="relative border-y border-line bg-zred">
        <div className="ticker-track flex w-max items-center whitespace-nowrap py-2.5">
          {Array.from({ length: 4 }).flatMap((_, r) =>
            ['CLUB KITS', '★', 'NATIONAL TEAMS', '★', 'CRICKET WORLD CUP', '★', 'RETRO CLASSICS', '★', 'FREE CUSTOM PRINTING', '★', 'NATIONWIDE DELIVERY', '★'].map((t, i) => (
              <span key={`${r}-${i}`} className="mx-6 font-cond text-sm font-bold uppercase tracking-[0.3em] text-white/95">{t}</span>
            )),
          )}
        </div>
      </div>
    </section>
  )
}

/* ================= SHOP BY CLUB ================= */
function ShopByClubs() {
  const { products } = useStore()
  const clubs = useMemo(() => {
    const map = new Map<string, typeof products>()
    for (const p of products) if (p.category === 'club') {
      if (!map.has(p.team)) map.set(p.team, [])
      map.get(p.team)!.push(p)
    }
    return Array.from(map.entries())
  }, [products])

  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24">
      <div className="reveal flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="section-label">Shop by football clubs</span>
          <h2 className="h-display mt-3 text-4xl md:text-6xl">The Giants' <span className="text-zred">Wall</span></h2>
        </div>
        <Link to="/shop/club" className="btn btn-ghost">All club kits <ArrowRight size={15} /></Link>
      </div>
      <div className="reveal mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {clubs.slice(0, 12).map(([team, ps]) => (
          <Link key={team} to={`/shop/club?team=${encodeURIComponent(team)}`} className="group/c card relative overflow-hidden p-4 transition-all hover:border-zred/50 hover:bg-panel2">
            <div className="flex h-24 items-center justify-center">
              <span className="block h-full w-20 transition-transform duration-500 group-hover/c:scale-110 group-hover/c:-rotate-3">
                <ProductVisual product={ps[0]} className="h-full w-full" />
              </span>
            </div>
            <div className="mt-3 text-center">
              <div className="font-cond text-xs font-semibold uppercase tracking-wider">{team}</div>
              <div className="mt-0.5 text-[11px] text-neutral-500">{ps.length} kit{ps.length > 1 ? 's' : ''} · ৳{ps[0].basePrice}</div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

/* ================= FEATURED / TRENDING ================= */
function Featured() {
  const { products } = useStore()
  const [tab, setTab] = useState<'featured' | 'trending' | 'new'>('featured')
  const countdown = useCountdown()
  const list = products.filter((p) =>
    tab === 'featured' ? p.featured : tab === 'trending' ? p.trending : p.badge === 'NEW',
  ).slice(0, 8)
  /* Phase 1 — the flash-sale countdown only makes sense while something is
     actually on sale; hide the chip on catalogs without discounts. */
  const hasSale = products.some((p) => (p.discountPct ?? 0) > 0)
  const ref = useReveal<HTMLElement>()

  return (
    <section ref={ref} className="bg-charcoal py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="reveal flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="section-label">The jersey drop</span>
            <h2 className="h-display mt-3 text-4xl md:text-6xl">Featured & <span className="text-zred">Trending</span></h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {hasSale && (
              <span className="flash-chip chip border border-zred/50 bg-zred/10 text-zred">
                <Zap size={12} /> Flash sale ends in <span className="num-font tabular ml-1 text-white">{countdown}</span>
              </span>
            )}
            <div className="flex border border-line">
              {(['featured', 'trending', 'new'] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)}
                  className={cx('px-5 py-2.5 font-cond text-xs font-semibold uppercase tracking-widest transition-all', tab === t ? 'bg-zred text-white' : 'text-neutral-400 hover:text-white')}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="reveal mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {list.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </div>
    </section>
  )
}

/* ================= NATIONAL TEAMS ================= */
function National() {
  const { products } = useStore()
  const nat = products.filter((p) => p.category === 'national')
  /* CSS flags render identically on every OS — flag emoji show as two-letter
     text on Windows / older Android (Phase 1). */
  const flags: Record<string, string> = {
    Argentina: 'linear-gradient(180deg,#74ACDF 0% 33%,#ffffff 33% 66%,#74ACDF 66% 100%)',
    Brazil: 'radial-gradient(circle at 50% 42%,#012169 0% 10%,#FFDF00 10% 34%,#009C3B 34% 100%)',
    Portugal: 'linear-gradient(90deg,#046A38 0% 40%,#DA291C 40% 100%)',
    France: 'linear-gradient(90deg,#0055A4 0% 33%,#ffffff 33% 66%,#EF4135 66% 100%)',
    Germany: 'linear-gradient(180deg,#1a1a1a 0% 33%,#DD0000 33% 66%,#FFCE00 66% 100%)',
    Bangladesh: 'radial-gradient(circle at 45% 50%,#F42A41 0% 30%,#006A4E 30% 100%)',
  }
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24">
      <div className="reveal grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <span className="section-label">National team collections</span>
          <h2 className="h-display mt-3 text-4xl md:text-6xl">Pride of <span className="text-zred">Nations</span></h2>
          <p className="mt-5 max-w-lg leading-relaxed text-neutral-400">
            From the albiceleste stripes of world champions to the red and green of the Bangladesh Tigers — every nation, printed with your name and number.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {nat.filter((p) => p.type === 'Home Kit').map((p) => (
              <Link key={p.id} to={`/product/${p.slug}`} className="group/n card flex flex-col items-center p-3 transition-all hover:border-zred/50">
                <span className="h-16 w-14 transition-transform group-hover/n:scale-110"><ProductVisual product={p} className="h-full w-full" /></span>
                <span className="mt-2 font-cond text-[10px] font-semibold uppercase tracking-wider text-neutral-300">{p.team}</span>
                <span
                  title={p.team}
                  aria-hidden
                  className="mt-1 inline-block h-3 w-5 rounded-[2px] border border-white/25 shadow-sm"
                  style={{ background: flags[p.team] ?? '#262626' }}
                />
              </Link>
            ))}
          </div>
          <Link to="/shop/national" className="btn btn-red mt-8">Shop national kits <ArrowRight size={15} /></Link>
        </div>
        <div className="relative">
          <div className="grid grid-cols-2 gap-4">
            {nat.slice(0, 4).map((p, i) => (
              <Link key={p.id} to={`/product/${p.slug}`} className={cx('card group relative overflow-hidden p-6 transition-all hover:border-zred/50', i % 2 === 1 && 'translate-y-6')}>
                <ProductVisual product={p} className="mx-auto h-56 w-full transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute bottom-4 left-6">
                  <div className="font-cond text-xs font-semibold uppercase tracking-widest text-neutral-400">{p.team}</div>
                  <div className="num-font text-xl">{p.name.split(' ').slice(-2)[0]}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ================= CRICKET CAMPAIGN ================= */
function CricketCampaign() {
  const { banners } = useStore()
  const promo = banners.find((b) => b.slot === 'promo' && b.active)
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} className="relative overflow-hidden">
      <img src="/img/cricket.jpg" alt="Cricket World Cup campaign" className="absolute inset-0 h-full w-full object-cover object-[center_30%]" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/20" />
      <div className="relative mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-28">
        <div className="reveal max-w-xl">
          <span className="section-label">Cricket World Cup collection</span>
          <h2 className="h-display mt-4 text-4xl md:text-6xl">{promo?.title ?? 'World Cup Cricket Collection'}</h2>
          <p className="mt-5 text-neutral-300 md:text-lg">{promo?.subtitle ?? 'Tigers kit + every rival nation.'}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/shop/cricket" className="btn btn-red !px-8 !py-4">Shop Cricket Kits</Link>
            <Link to="/shop/cricket?team=Bangladesh" className="btn btn-ghost !px-8 !py-4">Tigers Collection</Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-neutral-400">
            {[
              [Trophy, '7 nations in stock'],
              [Printer, 'Free name & number'],
              [Truck, 'COD available'],
            ].map(([Icon, label]: any, i) => (
              <span key={i} className="inline-flex items-center gap-2"><Icon size={15} className="text-zred" /> {label}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ================= RETRO EDITORIAL ================= */
function Retro() {
  const { products } = useStore()
  const retro = products.filter((p) => p.category === 'retro').slice(0, 3)
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24">
      <div className="reveal grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="relative min-w-0 overflow-hidden">
          <img src="/img/retro.jpg" alt="Retro collection" className="h-full min-h-72 w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-transparent" />
          <div className="absolute bottom-0 p-7">
            <span className="chip bg-zred text-white">Archive Series</span>
            <h3 className="h-display mt-3 text-3xl md:text-4xl">Shirts that<br />made history</h3>
          </div>
        </div>
        <div className="min-w-0">
          <span className="section-label">Retro collection</span>
          <h2 className="h-display mt-3 text-4xl md:text-6xl">Back In <span className="text-zred">Time</span></h2>
          <p className="mt-4 max-w-xl leading-relaxed text-neutral-400">
            Hand-picked re-issues of the shirts that defined eras — '86 Mexico, the '99 Treble, 2002 Yokohama. Limited runs, vintage cuts, collector-grade prints.
          </p>
          <div className="mt-8 space-y-4">
            {retro.map((p) => (
              <Link key={p.id} to={`/product/${p.slug}`} className="group card flex items-center gap-5 p-4 transition-all hover:border-zred/50 hover:bg-panel2">
                <span className="h-20 w-20 shrink-0 transition-transform duration-500 group-hover:scale-110"><ProductVisual product={p} className="h-full w-full" /></span>
                <span className="min-w-0 flex-1">
                  <span className="chip bg-white/10 text-neutral-300">{p.season}</span>
                  <span className="mt-1 block truncate font-cond text-base font-semibold uppercase tracking-wide">{p.name}</span>
                  <span className="text-xs text-neutral-500">{p.desc.slice(0, 78)}…</span>
                </span>
                <span className="num-font shrink-0 text-lg text-zred">৳{p.basePrice.toLocaleString('en-IN')}</span>
              </Link>
            ))}
          </div>
          <Link to="/shop/retro" className="btn btn-white mt-8">Explore the archive <ArrowRight size={15} /></Link>
        </div>
      </div>
    </section>
  )
}

/* ================= CUSTOMIZATION ================= */
function Customization() {
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} className="bg-charcoal">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:px-6 md:py-24 lg:grid-cols-2">
        <div className="reveal relative order-2 lg:order-1">
          <img src="/img/custom.jpg" alt="Jersey customization" className="w-full object-cover" />
          <div className="card absolute -bottom-6 right-4 max-w-[240px] border-zred/40 bg-ink/95 p-5 backdrop-blur max-md:static max-md:mt-4 max-md:w-full">
            <div className="font-cond text-xs font-semibold uppercase tracking-widest text-zred">Live print preview</div>
            <p className="mt-2 text-sm text-neutral-300">Type your name once and see it on the shirt before you add to cart.</p>
          </div>
        </div>
        <div className="reveal order-1 lg:order-2">
          <span className="section-label">Jersey customization</span>
          <h2 className="h-display mt-3 text-4xl md:text-6xl">Your Name.<br /><span className="text-zred">Your Number.</span></h2>
          <p className="mt-5 max-w-lg leading-relaxed text-neutral-400">
            Official-style flock printing pressed in-house. Add any name up to 12 letters and any number 1–99 — the product page previews it live on the shirt.
          </p>
          <div className="mt-8 space-y-4">
            {[
              ['01', 'Pick your kit & size', 'Base ৳1,290 for S–XL. XXL / XXXL carry a ৳500 surcharge.'],
              ['02', 'Type name & number', 'Live back-of-shirt preview. ৳150 per print option.'],
              ['03', 'We press & ship', 'In-house heat press within 24h, then nationwide courier.'],
            ].map(([n, t, d]) => (
              <div key={n} className="flex gap-5">
                <span className="num-font shrink-0 text-3xl text-zred/80">{n}</span>
                <div className="border-l border-line pl-5">
                  <div className="font-cond text-base font-semibold uppercase tracking-wider">{t}</div>
                  <div className="mt-1 text-sm text-neutral-400">{d}</div>
                </div>
              </div>
            ))}
          </div>
          <Link to="/shop" className="btn btn-red mt-9 !px-8">Start customizing <Sparkles size={15} /></Link>
        </div>
      </div>
    </section>
  )
}

/* ================= PROMO BANNERS ================= */
function PromoBanners() {
  const { products } = useStore()
  const ref = useReveal<HTMLElement>()
  const acc = products.filter((p) => p.category === 'accessories').slice(0, 4)
  return (
    <section ref={ref} className="mx-auto max-w-7xl px-4 py-16 md:px-6">
      <div className="reveal grid gap-4 md:grid-cols-2">
        <Link to="/shop/retro" className="group relative overflow-hidden bg-gradient-to-br from-zred/25 to-charcoal p-8 md:p-10">
          <div className="stripe-bg absolute inset-0" />
          <div className="relative">
            <span className="chip bg-zred text-white">Save ৳500 × 2</span>
            <h3 className="h-display mt-3 text-3xl">Bundle &<br />save big</h3>
            <p className="mt-2 text-sm text-neutral-300">Buy any 2 jerseys and use code ZT10 for an extra 10% off.</p>
            <span className="mt-5 inline-flex items-center gap-2 font-cond text-sm font-semibold uppercase tracking-widest text-zred">Shop bundles <ArrowRight size={15} className="transition-transform group-hover:translate-x-1.5" /></span>
          </div>
        </Link>
        <Link to="/shop/accessories" className="group relative overflow-hidden bg-panel p-8 md:p-10">
          <div className="relative">
            <span className="chip bg-white text-ink">Fan gear</span>
            <h3 className="h-display mt-3 text-3xl">Complete<br />the kit</h3>
            <div className="mt-5 grid grid-cols-4 gap-3">
              {acc.map((p) => (
                <span key={p.id} className="block overflow-hidden border border-line">
                  <ProductVisual product={p} className="aspect-square w-full transition-transform group-hover:scale-110" />
                </span>
              ))}
            </div>
            <span className="mt-5 inline-flex items-center gap-2 font-cond text-sm font-semibold uppercase tracking-widest text-zred">Balls · Boots · Scarves <ArrowRight size={15} className="transition-transform group-hover:translate-x-1.5" /></span>
          </div>
        </Link>
      </div>
    </section>
  )
}

/* ================= TESTIMONIALS ================= */
function Testimonials() {
  const [i, setI] = useState(0)
  const t = TESTIMONIALS[i]
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} className="bg-charcoal py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="reveal flex items-end justify-between gap-4">
          <div>
            <span className="section-label">Customer testimonials</span>
            <h2 className="h-display mt-3 text-4xl md:text-6xl">From the <span className="text-zred">Terraces</span></h2>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setI((i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)} className="grid h-11 w-11 place-items-center border border-line text-neutral-300 transition-all hover:border-zred hover:bg-zred" aria-label="Previous"><ChevronLeft size={18} /></button>
            <button onClick={() => setI((i + 1) % TESTIMONIALS.length)} className="grid h-11 w-11 place-items-center border border-line text-neutral-300 transition-all hover:border-zred hover:bg-zred" aria-label="Next"><ChevronRight size={18} /></button>
          </div>
        </div>
        <div className="reveal mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="card relative p-8 md:p-10">
            <Quote size={44} className="absolute right-8 top-8 text-zred/20" />
            <RatingStars rating={t.rating} size={18} />
            <p className="mt-5 text-xl leading-relaxed text-neutral-100 md:text-2xl">“{t.text}”</p>
            <div className="mt-7 flex items-center gap-4">
              <span className="grid h-12 w-12 place-items-center bg-zred font-display text-lg">{t.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
              <div>
                <div className="font-cond font-semibold uppercase tracking-wider">{t.name}</div>
                <div className="text-xs text-neutral-500">{t.role}</div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[['4.9', 'Average rating'], ['2,800+', 'Kits printed'], ['48h', 'Avg. delivery Dhaka'], ['98%', 'Repeat buyers']].map(([v, l]) => (
              <div key={l} className="card flex flex-col justify-center p-6">
                <div className="num-font text-3xl text-zred">{v}</div>
                <div className="mt-1 font-cond text-[11px] uppercase tracking-[0.2em] text-neutral-400">{l}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="reveal mt-6 flex gap-2">
          {TESTIMONIALS.map((_, idx) => (
            <button key={idx} onClick={() => setI(idx)} className={cx('h-1 transition-all', idx === i ? 'w-10 bg-zred' : 'w-5 bg-white/20')} aria-label={`Testimonial ${idx + 1}`} />
          ))}
        </div>
      </div>
    </section>
  )
}

/* ================= VALUES STRIP ================= */
function Values() {
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} className="border-y border-line bg-ink">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-10 md:grid-cols-4 md:px-6">
        {[
          [Printer, 'Free custom printing', 'On orders over ৳2,500'],
          [BadgeCheck, 'Quality checked', 'Every shirt inspected'],
          [Truck, 'Nationwide delivery', '1–4 days via courier'],
          [Shield, 'Secure demo checkout', 'bKash · Nagad · COD'],
        ].map(([Icon, t, d]: any) => (
          <div key={t} className="reveal flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center border border-line bg-panel text-zred"><Icon size={20} /></span>
            <div>
              <div className="font-cond text-sm font-semibold uppercase tracking-wider">{t}</div>
              <div className="text-xs text-neutral-500">{d}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ================= PAGE ================= */
export default function Home() {
  const { banners, homeSections } = useStore()
  const hero = banners.find((b) => b.slot === 'hero' && b.active)

  /* homepage management (Phase 3) — admin controls visibility + order of blocks */
  const SECTION_MAP: Record<string, React.ReactNode> = {
    hero: <Hero key="hero" title={hero?.title ?? 'WEAR THE GAME'} subtitle={hero?.subtitle ?? 'Premium club, national and cricket jerseys — printed your way, delivered across Bangladesh.'} />,
    clubs: <ShopByClubs key="clubs" />,
    featured: <Featured key="featured" />,
    national: <National key="national" />,
    cricket: <CricketCampaign key="cricket" />,
    retro: <Retro key="retro" />,
    customization: <Customization key="customization" />,
    promo: <PromoBanners key="promo" />,
    testimonials: <Testimonials key="testimonials" />,
  }
  const ordered = homeSections.filter((s) => s.active && SECTION_MAP[s.id]).map((s) => SECTION_MAP[s.id])

  return (
    <>
      {ordered.length > 0 ? ordered : <Hero title="WEAR THE GAME" subtitle="Premium club, national and cricket jerseys — printed your way, delivered across Bangladesh." />}
      <RecentStrip title="Back In Your Locker" />
      <Values />
    </>
  )
}
