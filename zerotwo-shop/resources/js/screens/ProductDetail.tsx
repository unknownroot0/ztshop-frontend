import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, setPageTitle } from '../lib/router'
import { Heart, ShoppingBag, ChevronRight, Truck, RotateCcw, Printer, ShieldCheck, Star } from 'lucide-react'
import { useStore } from '../lib/store'
import { bdt, cx, lineTotal, unitPrice, preDiscountUnitPrice, sizeStockLeft, discountedBase } from '../lib/utils'
import ProductVisual from '../components/ProductVisual'
import RatingStars from '../components/RatingStars'
import RecentStrip from '../components/RecentStrip'
import { Badge } from '../components/ProductCard'
import type { Size, Version } from '../lib/types'

const VIEWS = [
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'fabric', label: 'Fabric' },
  { id: 'collar', label: 'Collar' },
] as const

export default function ProductDetail() {
  const { slug } = useParams()
  const nav = useNavigate()
  const { productBySlugOrId, settings, addToCart, toast, inWishlist, toggleWishlist, session, reviews, addReview, pushRecent } = useStore()

  const product = productBySlugOrId(slug ?? '')

  useEffect(() => {
    if (product) {
      pushRecent(product.id)
      setPageTitle(`${product.name} — ZERO TWO SHOP`)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id])
  const [size, setSize] = useState<Size | undefined>(undefined)
  const [version, setVersion] = useState<Version>('fan')
  const [name, setName] = useState('')
  const [number, setNumber] = useState('')
  const [qty, setQty] = useState(1)
  const [view, setView] = useState<string>((product?.images?.length ?? 0) > 0 ? 'img-0' : 'front')
  const [tab, setTab] = useState<'desc' | 'sizes' | 'shipping'>('desc')

  useEffect(() => {
    setSize(undefined); setVersion('fan'); setName(''); setNumber(''); setQty(1)
    setView((productBySlugOrId(slug ?? '')?.images?.length ?? 0) > 0 ? 'img-0' : 'front')
    setTab('desc')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug])

  const productReviews = useMemo(
    () => reviews.filter((r) => r.productId === product?.id),
    [reviews, product?.id],
  )

  // Gallery = uploaded photos first, then the studio kit views.
  const gallery = useMemo(() => [
    ...(product?.images ?? []).map((src, i) => ({ id: `img-${i}`, label: `Photo ${i + 1}`, img: src as string | undefined })),
    ...VIEWS.map((v) => ({ id: v.id as string, label: v.label, img: undefined as string | undefined })),
  ], [product?.images])

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="h-display text-4xl">Kit not found</h1>
        <p className="mt-3 text-neutral-400">This jersey may have sold out of the demo locker.</p>
        <Link to="/shop" className="btn btn-red mt-8">Back to shop</Link>
      </div>
    )
  }

  const price = unitPrice(product, size ?? 'M', version, settings)
  const isJersey = product.isJersey
  const hasSizeSurcharge = size === 'XXL' || size === 'XXXL'
  const total = lineTotal(product, size, version, qty, name, number, settings)
  const wished = inWishlist(product.id)
  const pct = product.discountPct ?? 0
  const listPrice = preDiscountUnitPrice(product, size ?? 'M', version, settings)
  const galleryItem = gallery.find((g) => g.id === view) ?? gallery[0]
  const selectedLeft = size ? sizeStockLeft(product, size) : null
  const qtyCap = selectedLeft !== null ? Math.max(1, selectedLeft) : 10

  const addToCartFn = (goCart?: boolean) => {
    if (product.stock <= 0) { toast(`${product.name} is out of stock`, 'warn'); return }
    if (isJersey && !size) { toast('Please select a size first', 'warn'); return }
    if (size && selectedLeft !== null && selectedLeft <= 0) { toast(`Size ${size} is sold out`, 'warn'); return }
    if (qty > qtyCap) { toast(`Only ${qtyCap} unit(s) available${size ? ` in ${size}` : ''}`, 'warn'); return }
    const r = addToCart({
      productId: product.id,
      size: (size ?? 'OS') as Size,
      version,
      qty,
      customName: name.trim() || undefined,
      customNumber: number.trim() || undefined,
    })
    if (!r.ok) { toast(r.message ?? 'Could not add to cart', 'warn'); return }
    if (r.message) toast(r.message, 'warn')
    else toast(`${product.name}${size ? ` · ${size}` : ''} added to cart`)
    if (goCart) nav('/cart')
  }

  const submitReview = (e: React.FormEvent) => {
    e.preventDefault()
    const form = e.target as HTMLFormElement
    const fd = new FormData(form)
    const rating = Number(fd.get('rating') ?? 5)
    addReview({
      productId: product.id,
      name: (fd.get('name') as string) || session?.name || 'Anonymous',
      rating,
      title: (fd.get('title') as string) || 'Review',
      body: (fd.get('body') as string) || '',
      verified: !!session,
    })
    toast('Thanks! Your review is live.')
    form.reset()
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-12">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-500">
        <Link to="/" className="hover:text-zred">Home</Link>
        <ChevronRight size={12} />
        <Link to={`/shop/${product.category}`} className="hover:text-zred">{product.league}</Link>
        <ChevronRight size={12} />
        <span className="text-neutral-300">{product.team}</span>
        <ChevronRight size={12} />
        <span className="text-neutral-300">{product.name}</span>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[1.05fr_1fr] xl:gap-16">
        {/* ============ GALLERY ============ */}
        <div>
          <div className="card relative overflow-hidden">
            <Badge badge={product.badge} />
            {galleryItem?.img ? (
              <img src={galleryItem.img} alt={product.name} className="aspect-square w-full object-cover" />
            ) : (
              <ProductVisual
                product={product}
                view={(galleryItem?.id ?? 'front') as (typeof VIEWS)[number]['id']}
                forceStudio
                name={name.trim() || undefined}
                number={number.trim() || undefined}
                className="aspect-square w-full"
              />
            )}
            <span className="absolute bottom-4 left-4 chip bg-black/60 text-neutral-300 backdrop-blur">
              {galleryItem?.img ? 'Uploaded photo' : `ZeroTwo Studio · ${galleryItem?.label ?? 'front'}`}
            </span>
          </div>
          <div className={cx('mt-3 grid gap-3', gallery.length > 4 ? 'grid-cols-4 sm:grid-cols-5' : 'grid-cols-4')}>
            {gallery.map((g) => (
              <button
                key={g.id}
                onClick={() => setView(g.id)}
                className={cx('card overflow-hidden p-1 transition-all', view === g.id ? 'border-zred' : 'hover:border-white/30')}
                aria-label={`View ${g.label}`}
              >
                {g.img ? (
                  <img src={g.img} alt={g.label} className="w-full object-cover" />
                ) : (
                  <ProductVisual product={product} view={g.id as (typeof VIEWS)[number]['id']} forceStudio name={name.trim() || undefined} number={number.trim() || undefined} className="w-full" />
                )}
                <span className="block py-1 text-center font-cond text-[10px] font-semibold uppercase tracking-widest text-neutral-500">{g.label}</span>
              </button>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-neutral-500">
            Every ZeroTwo kit is rendered in-studio — crest heat-pressed, sponsor print, official colourway.
          </p>
        </div>

        {/* ============ BUY PANEL ============ */}
        <div>
          <div className="flex items-center gap-3">
            <span className="chip bg-white/10 text-neutral-300">{product.league}</span>
            <span className="chip bg-zred/15 text-zred">{product.type}</span>
            {product.season && <span className="chip bg-white/10 text-neutral-400">Season {product.season}</span>}
          </div>
          <h1 className="h-display mt-4 text-3xl md:text-5xl">{product.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-2">
              <RatingStars rating={product.rating} size={15} />
              <span className="font-semibold text-white">{product.rating.toFixed(1)}</span>
              <span className="text-neutral-500">({product.reviews} reviews)</span>
            </span>
            <span className={cx('inline-flex items-center gap-1.5', (selectedLeft ?? product.stock) > settings.lowStockThreshold ? 'text-emerald-400' : (selectedLeft ?? product.stock) <= 0 ? 'text-zred' : 'text-amber-400')}>
              <span className={cx('h-2 w-2 rounded-full pulse-dot', (selectedLeft ?? product.stock) > settings.lowStockThreshold ? 'bg-emerald-400' : (selectedLeft ?? product.stock) <= 0 ? 'bg-zred' : 'bg-amber-400')} />
              {selectedLeft !== null
                ? selectedLeft > settings.lowStockThreshold ? `In stock · ${selectedLeft} pcs in ${size}` : selectedLeft > 0 ? `Low stock · ${selectedLeft} pcs left in ${size}` : `Size ${size} sold out`
                : product.stock > settings.lowStockThreshold ? `In stock · ${product.stock} pcs` : product.stock > 0 ? `Low stock · ${product.stock} pcs left` : 'Out of stock'}
            </span>
          </div>

          {/* live price */}
          <div className="mt-6 flex flex-wrap items-end gap-4">
            <span className="num-font text-5xl text-white">{bdt(price)}</span>
            {pct > 0 && (
              <>
                <span className="num-font pb-2 text-2xl text-neutral-500 line-through">{bdt(listPrice)}</span>
                <span className="chip bg-emerald-500/15 text-emerald-400">-{pct}% sale</span>
              </>
            )}
            <span className="pb-1.5 text-sm text-neutral-500">base {bdt(product.basePrice)}{hasSizeSurcharge && <span className="text-zred"> + {bdt(size === 'XXL' ? settings.surchargeXXL : settings.surchargeXXXL)} {size} surcharge</span>}{version === 'player' && <span className="text-zred"> + {bdt(settings.playerUpcharge)} player version</span>}</span>
          </div>
          <p className="mt-1 text-xs text-neutral-500">Incl. VAT where applicable · Free custom printing over ৳2,500</p>

          {/* version */}
          <div className="mt-8">
            <div className="font-cond text-sm font-semibold uppercase tracking-widest text-neutral-300">Version</div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {(['fan', 'player'] as Version[]).map((v) => (
                <button
                  key={v}
                  onClick={() => setVersion(v)}
                  className={cx('card relative p-4 text-left transition-all', version === v ? 'border-zred bg-zred/5' : 'hover:border-white/30')}
                >
                  <span className="font-cond text-sm font-bold uppercase tracking-wider">{v === 'fan' ? 'Fan Version' : 'Player Version'}</span>
                  <span className="mt-1 block text-xs text-neutral-400">{v === 'fan' ? 'Supporters fit · standard print' : 'On-pitch slim fit · bonded badges'}</span>
                  <span className={cx('num-font mt-2 block text-lg', version === v ? 'text-zred' : 'text-neutral-300')}>
                    {bdt(unitPrice(product, size ?? 'M', v, settings))}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* size */}
          {isJersey && (
            <div className="mt-7">
              <div className="flex items-center justify-between">
                <span className="font-cond text-sm font-semibold uppercase tracking-widest text-neutral-300">Size — price updates instantly</span>
                <button onClick={() => setTab('sizes')} className="text-xs text-zred underline underline-offset-4">Size chart</button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.sizes.map((s) => {
                  const left = sizeStockLeft(product, s)
                  const out = left !== null && left <= 0
                  return (
                    <button
                      key={s}
                      onClick={() => !out && setSize(s)}
                      disabled={out}
                      title={out ? `Size ${s} is out of stock` : left !== null ? `${left} pcs in ${s}` : undefined}
                      className={cx('relative h-12 w-14 border font-cond text-sm font-bold transition-all',
                        out ? 'cursor-not-allowed border-line/60 text-neutral-600 line-through opacity-50'
                          : size === s ? 'border-zred bg-zred text-white' : 'border-line text-neutral-300 hover:border-white/50 hover:text-white')}
                    >
                      {s}
                      {!out && (s === 'XXL' || s === 'XXXL') && (
                        <span className={cx('absolute -top-2 -right-2 rounded-sm px-1 text-[9px] font-bold', size === s ? 'bg-white text-zred' : 'bg-zred text-white')}>
                          +{bdt(s === 'XXL' ? settings.surchargeXXL : settings.surchargeXXXL).replace('৳', '')}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
              {!size && <p className="mt-2 text-xs text-neutral-500">Select a size to see your exact price.</p>}
            </div>
          )}

          {/* customization */}
          {isJersey && (
            <div className="mt-7 card border-dashed p-5">
              <div className="flex items-center justify-between">
                <span className="font-cond text-sm font-semibold uppercase tracking-widest text-neutral-200">Customize — free preview, ৳{settings.customNameFee} per print</span>
                <Printer size={16} className="text-zred" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs text-neutral-500">Name (max 12 letters)</label>
                  <input
                    value={name}
                    maxLength={12}
                    onChange={(e) => {
                      const v = e.target.value.replace(/[^a-zA-Z .]/g, '').toUpperCase()
                      setName(v)
                      /* Phase 1 — jump to the BACK view so the print preview is visible immediately. */
                      if (v.trim() && view !== 'back') setView('back')
                    }}
                    placeholder="E.g. MESSI"
                    className="field !py-2.5 font-cond font-semibold tracking-widest"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-neutral-500">Number (0–99)</label>
                  <input
                    value={number}
                    maxLength={2}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, '').slice(0, 2)
                      setNumber(v)
                      if (v && view !== 'back') setView('back')
                    }}
                    placeholder="E.g. 10"
                    className="field !py-2.5 font-display text-lg"
                  />
                </div>
              </div>
              {(name.trim() || number.trim()) && (
                <p className="mt-3 text-xs text-zred">Live preview active — your print is shown on the BACK view.</p>
              )}
            </div>
          )}

          {/* qty + cart */}
          <div className="mt-7 flex flex-wrap items-stretch gap-3">
            <div className="flex items-stretch border border-line">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="w-11 font-cond text-lg hover:bg-panel">−</button>
              <span className="grid w-12 place-items-center num-font text-lg">{qty}</span>
              <button onClick={() => setQty(Math.min(qtyCap, qty + 1))} className="w-11 font-cond text-lg hover:bg-panel">+</button>
            </div>
            <button onClick={() => { toggleWishlist(product.id); toast(wished ? 'Removed from wishlist' : 'Saved to wishlist') }} className="btn btn-ghost flex-1 !py-4"><Heart size={16} /> {wished ? 'In Wishlist ✓' : 'Add to Wishlist'}</button>
            <button onClick={() => addToCartFn(true)} disabled={product.stock <= 0} title={product.stock <= 0 ? 'Out of stock' : undefined} className="btn btn-red flex-1 !py-4 disabled:cursor-not-allowed disabled:opacity-50"><ShoppingBag size={16} /> {product.stock <= 0 ? 'Out of Stock' : <>Add to Cart · {bdt(total)}</>}</button>
          </div>

          {/* trust row */}
          <div className="mt-8 grid grid-cols-3 gap-3 text-xs">
            {[
              [Truck, '1–4 day nationwide delivery'],
              [RotateCcw, '7-day easy exchange'],
              [ShieldCheck, 'Demo-only secure checkout'],
            ].map(([Icon, t]: any) => (
              <div key={t} className="card flex flex-col items-center gap-2 p-3 text-center text-neutral-400">
                <Icon size={18} className="text-zred" /> {t}
              </div>
            ))}
          </div>

          {/* tabs */}
          <div className="mt-10">
            <div className="flex border-b border-line">
              {([['desc', 'Description'], ['sizes', 'Size Chart'], ['shipping', 'Delivery & Returns']] as const).map(([id, label]) => (
                <button key={id} onClick={() => setTab(id)}
                  className={cx('px-5 py-3 font-cond text-sm font-semibold uppercase tracking-widest transition-all', tab === id ? 'border-b-2 border-zred text-white' : 'text-neutral-500 hover:text-white')}>
                  {label}
                </button>
              ))}
            </div>
            <div className="py-5 text-sm leading-relaxed text-neutral-400">
              {tab === 'desc' && (
                <div className="space-y-3">
                  <p>{product.desc}</p>
                  <p>Every ZeroTwo shirt ships in premium packaging with authenticity card. Wash cold, inside-out, do not iron print. Brand: ZERO TWO SHOP — Dhaka, Bangladesh.</p>
                </div>
              )}
              {tab === 'sizes' && (
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line text-left font-cond text-xs uppercase tracking-widest text-neutral-500">
                      <th className="py-2.5">Size</th><th>Chest (in)</th><th>Length (in)</th><th>Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['S', '36–38', '27'], ['M', '38–40', '28'], ['L', '40–42', '29'], ['XL', '42–44', '30'],
                      ['XXL', '44–46', '31'], ['XXXL', '46–48', '32'],
                    ].map(([s, c, l]) => (
                      <tr key={s} className="border-b border-line/50">
                        <td className="py-2.5 font-cond font-semibold text-white">{s}</td>
                        <td>{c}</td><td>{l}</td>
                        <td className={cx('font-semibold', (s === 'XXL' || s === 'XXXL') ? 'text-zred' : 'text-neutral-300')}>
                          {bdt(unitPrice(product, s as Size, 'fan', settings))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {tab === 'shipping' && (
                <ul className="space-y-2.5">
                  <li>· Inside Dhaka: ৳{settings.shipDhaka} — 1–2 days via Pathao / ZT fleet.</li>
                  <li>· Outside Dhaka: ৳{settings.shipOutside} — 2–4 days via Steadfast.</li>
                  <li>· Free shipping on orders over {bdt(settings.freeShipOver)}.</li>
                  <li>· Unprinted items: 7-day exchange with tags intact. Customized items: defect-only exchange.</li>
                  <li>· This is a design prototype — checkout and payments are demonstration flows.</li>
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ============ RELATED ============ */}
      <Related team={product.team} category={product.category} currentId={product.id} />

      {/* ============ RECENTLY VIEWED ============ */}
      <RecentStrip excludeId={product.id} title="Back In Your Locker" />

      {/* ============ REVIEWS ============ */}
      <section className="mt-16 border-t border-line pt-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_380px]">
          <div className="min-w-0">
            <div className="flex items-end justify-between">
              <h2 className="h-display text-3xl md:text-4xl">Customer <span className="text-zred">Reviews</span></h2>
              <span className="inline-flex items-center gap-2 text-sm text-neutral-400"><RatingStars rating={product.rating} size={16} /> {product.rating.toFixed(1)} / 5</span>
            </div>
            <div className="mt-6 space-y-4">
              {productReviews.length === 0 && <p className="card p-8 text-center text-neutral-500">Be the first to review this kit.</p>}
              {productReviews.map((r) => (
                <div key={r.id} className="card p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-panel2 font-cond text-sm font-bold text-zred">{r.name.slice(0, 2).toUpperCase()}</span>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 font-cond text-sm font-semibold uppercase tracking-wider">{r.name}
                        {r.verified && <span className="chip bg-emerald-500/15 text-emerald-400">Verified buyer</span>}
                      </div>
                      <RatingStars rating={r.rating} size={12} className="mt-0.5" />
                    </div>
                    <span className="text-xs text-neutral-500">{r.date}</span>
                  </div>
                  <div className="mt-3 font-cond font-semibold uppercase tracking-wide">{r.title}</div>
                  <p className="mt-1.5 text-sm text-neutral-400">{r.body}</p>
                </div>
              ))}
            </div>
          </div>
          <form onSubmit={submitReview} className="card h-fit min-w-0 p-6">
            <h3 className="font-display text-xl">WRITE A REVIEW</h3>
            <p className="mt-1 text-xs text-neutral-500">Share your fit experience — it helps other fans.</p>
            <div className="mt-5 space-y-3">
              <div>
                <label className="mb-1.5 block text-xs text-neutral-500">Rating</label>
                <div className="flex flex-wrap gap-2">
                  {[5, 4, 3, 2, 1].map((r) => (
                    <label key={r} className="flex cursor-pointer items-center gap-1.5 border border-line px-3 py-2 text-sm hover:border-zred">
                      <input type="radio" name="rating" value={r} defaultChecked={r === 5} className="accent-[#e5152c]" /> {r}<Star size={12} className="text-amber-400" fill="currentColor" strokeWidth={0} />
                    </label>
                  ))}
                </div>
              </div>
              <input name="name" placeholder={session?.name ?? 'Your name'} className="field" />
              <input name="title" placeholder="Review headline" className="field" required />
              <textarea name="body" placeholder="How is the fit, fabric, printing?" rows={4} className="field resize-none" required />
              <button className="btn btn-red w-full">Submit review</button>
            </div>
          </form>
        </div>
      </section>
    </div>
  )
}

function Related({ team, category, currentId }: { team: string; category: string; currentId: string }) {
  const { products } = useStore()
  const rel = products.filter((p) => p.id !== currentId && (p.team === team || p.category === category)).slice(0, 4)
  if (!rel.length) return null
  return (
    <section className="mt-16">
      <div className="flex items-end justify-between">
        <h2 className="h-display text-3xl md:text-4xl">Complete the <span className="text-zred">Look</span></h2>
        <Link to={`/shop/${category}`} className="text-sm font-semibold uppercase tracking-widest text-zred">View all →</Link>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
        {rel.map((p) => (
          <Link key={p.id} to={`/product/${p.slug}`} className="group">
            <div className="card overflow-hidden"><ProductVisual product={p} className="aspect-square w-full transition-transform duration-500 group-hover:scale-105" /></div>
            <div className="mt-3 font-cond text-sm font-semibold uppercase tracking-wide group-hover:text-zred">{p.name}</div>
            <div className="num-font text-base text-neutral-300">
              {bdt(discountedBase(p))}
              {(p.discountPct ?? 0) > 0 && <span className="ml-1.5 text-xs text-neutral-500 line-through">{bdt(p.basePrice)}</span>}
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
