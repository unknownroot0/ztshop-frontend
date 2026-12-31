import {  useEffect, useMemo, useState  } from 'react'
import { Plus, Pencil, Trash2, Search, PackageX, Upload, X } from 'lucide-react'
import { useStore } from '../../lib/store'
import { useLocation } from '../../lib/router'
import { bdt, cx, uid, fileToDataUrl, discountedBase } from '../../lib/utils'
import ProductVisual from '../../components/ProductVisual'
import { Modal, PageHead, TH, TD, TableWrap, Toggle, ConfirmDialog, EmptyState, EmptyRow, Field } from './ui'
import type { Product, Category, Pattern, Size } from '../../lib/types'

const PATTERNS: Pattern[] = ['plain', 'stripes', 'hoops', 'sash', 'half', 'center', 'gradient', 'shoulder']
const SIZES: Size[] = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL']

const blank = (): Product => ({
  id: uid('p-'), slug: '', name: 'New Jersey', team: 'New Team', category: 'club', league: 'La Liga',
  type: 'Home Kit', basePrice: 1290, isJersey: true, kit: { primary: '#e5152c', secondary: '#101014', pattern: 'plain', numberColor: '#ffffff' },
  sizes: [...SIZES], rating: 4.5, reviews: 0, stock: 50, desc: 'Custom kit created from the admin panel.',
  season: '25/26',
})

export default function AdminProducts() {
  const { products, categories, upsertProduct, deleteProduct, resetProducts, toast } = useStore()
  const [q, setQ] = useState('')
  /* Phase 3 quick-jump palette: /admin/products?q=<name> pre-fills the filter */
  const loc = useLocation()
  useEffect(() => {
    const pq = new URLSearchParams(loc.search).get('q')
    if (pq !== null) setQ(pq)
  }, [loc.search])
  const [cat, setCat] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [confirming, setConfirming] = useState<Product | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [errors, setErrors] = useState<{ name?: string; basePrice?: string }>({})
  const [imgBusy, setImgBusy] = useState(false)

  const addImages = async (files: FileList | null) => {
    if (!editing || !files || files.length === 0) return
    setImgBusy(true)
    try {
      const urls: string[] = []
      for (const f of Array.from(files).slice(0, 6)) {
        if (!f.type.startsWith('image/')) continue
        urls.push(await fileToDataUrl(f))
      }
      if (urls.length === 0) { toast('No usable image files found', 'warn'); return }
      const imgs = [...(editing.images ?? []), ...urls].slice(0, 6)
      setEditing({ ...editing, images: imgs })
      toast(`${urls.length} photo${urls.length > 1 ? 's' : ''} added — first image becomes the cover`)
    } finally {
      setImgBusy(false)
    }
  }

  const removeImage = (i: number) => {
    if (!editing) return
    const imgs = (editing.images ?? []).filter((_, idx) => idx !== i)
    setEditing({ ...editing, images: imgs.length > 0 ? imgs : undefined })
  }

  const list = useMemo(() => {
    let l = products
    const s = q.toLowerCase()
    if (s) l = l.filter((p) => (p.name + p.team + p.league).toLowerCase().includes(s))
    if (cat) l = l.filter((p) => p.category === cat)
    return l
  }, [products, q, cat])

  const openNew = () => { setEditing(blank()); setIsNew(true) }
  const openEdit = (p: Product) => { setEditing({ ...p }); setIsNew(false) }

  const save = async () => {
    if (!editing) return
    const errs: typeof errors = {}
    if (!editing.name.trim()) errs.name = 'Product name is required.'
    if (!Number.isFinite(editing.basePrice) || editing.basePrice <= 0) errs.basePrice = 'Base price must be greater than ৳0.'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    const p = { ...editing, slug: editing.slug || editing.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') }
    /* Phase 4 — writes go through the controllers (database-backed catalog) */
    const res = await upsertProduct(p)
    if (!res.ok) {
      toast(res.error ?? 'The store rejected this product', 'warn')
      return
    }
    setEditing(null)
    toast(res.persisted ? (isNew ? 'Product created' : 'Product updated') : 'Saved in this browser — store API unreachable', res.persisted ? 'ok' : 'warn')
  }

  const confirmDelete = async () => {
    if (!confirming) return
    await deleteProduct(confirming.id)
    toast(`${confirming.name} deleted`)
    setConfirming(null)
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Product Management"
        sub={`${products.length} products · edits apply instantly to the storefront`}
        action={<button onClick={openNew} className="btn btn-red !py-2.5"><Plus size={15} /> Add product</button>}
      />

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-52">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, teams…" className="field !pl-10" />
        </div>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="field !w-auto">
          <option value="">All collections</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button onClick={() => setConfirmReset(true)} className="btn btn-dark !py-2.5 text-xs">Restore demo catalog</button>
      </div>

      <TableWrap>
        <thead>
          <tr className="border-b border-line">
            <TH>Product</TH><TH>Collection</TH><TH>Base price</TH><TH>Stock</TH><TH>Badge</TH><TH>Status</TH><TH></TH>
          </tr>
        </thead>
        <tbody>
          {list.length === 0 && (
            <EmptyRow colSpan={7}>
              <EmptyState
                icon={PackageX}
                compact
                title="No products match"
                desc="Try a different search term or collection filter."
                action={<button onClick={() => { setQ(''); setCat('') }} className="btn btn-dark !py-2">Clear filters</button>}
              />
            </EmptyRow>
          )}
          {list.slice(0, 60).map((p) => (
            <tr key={p.id} className="border-b border-line/50 hover:bg-panel/50">
              <TD>
                <div className="flex items-center gap-3">
                  <span className="h-12 w-10 shrink-0 overflow-hidden bg-charcoal"><ProductVisual product={p} className="h-full w-full" /></span>
                  <div>
                    <div className="font-cond font-semibold uppercase tracking-wide text-white">{p.name}</div>
                    <div className="text-xs text-neutral-500">{p.team} · {p.type}</div>
                  </div>
                </div>
              </TD>
              <TD><span className="chip bg-white/5 text-neutral-300">{p.category}</span></TD>
              <TD className="num-font">
                {p.discountPct ? (
                  <span className="inline-flex flex-wrap items-baseline gap-2">
                    <span className="text-zred">{bdt(discountedBase(p))}</span>
                    <span className="text-xs text-neutral-500 line-through">{bdt(p.basePrice)}</span>
                    <span className="chip bg-emerald-500/15 text-emerald-400">-{p.discountPct}%</span>
                  </span>
                ) : bdt(p.basePrice)}
              </TD>
              <TD className={cx('num-font', p.stock === 0 ? 'text-zred' : p.stock <= 20 ? 'text-amber-400' : '')}>{p.stock}</TD>
              <TD>{p.badge ? <span className={cx('chip', p.badge === 'NEW' ? 'bg-white text-ink' : p.badge === 'LIMITED' ? 'bg-white/10' : 'bg-zred text-white')}>{p.badge}</span> : '—'}</TD>
              <TD>
                <span className={cx('chip', p.featured ? 'bg-emerald-500/15 text-emerald-400' : 'bg-white/5 text-neutral-400')}>
                  {p.featured ? 'Featured' : p.trending ? 'Trending' : 'Standard'}
                </span>
              </TD>
              <TD>
                <div className="flex justify-end gap-1.5">
                  <button onClick={() => openEdit(p)} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-white" aria-label="Edit"><Pencil size={14} /></button>
                  <button onClick={() => setConfirming(p)} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-zred" aria-label="Delete"><Trash2 size={14} /></button>
                </div>
              </TD>
            </tr>
          ))}
        </tbody>
      </TableWrap>

      {/* editor */}
      {editing && (
        <Modal open onClose={() => setEditing(null)} title={isNew ? 'New Product' : 'Edit Product'} wide>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" required error={errors.name} className="sm:col-span-2">
              <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="field" />
            </Field>
            <Field label="Team" required>
              <input value={editing.team} onChange={(e) => setEditing({ ...editing, team: e.target.value })} className="field" />
            </Field>
            <Field label="Collection">
              <select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value as Category })} className="field">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="League / Group">
              <input value={editing.league} onChange={(e) => setEditing({ ...editing, league: e.target.value })} className="field" />
            </Field>
            <Field label="Type">
              <input value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value })} className="field" />
            </Field>
            <Field label="Base price (৳)" hint="S/M/L/XL price — XXL/XXXL add the size surcharge" required error={errors.basePrice}>
              <input type="number" value={editing.basePrice} onChange={(e) => setEditing({ ...editing, basePrice: Number(e.target.value) })} className="field" />
            </Field>
            <Field label="Stock">
              <input type="number" value={editing.stock} onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })} className="field" />
            </Field>
            <Field label="Badge">
              <select value={editing.badge ?? ''} onChange={(e) => setEditing({ ...editing, badge: (e.target.value || undefined) as Product['badge'] })} className="field">
                <option value="">None</option><option value="NEW">NEW</option><option value="HOT">HOT</option>
                <option value="BESTSELLER">BESTSELLER</option><option value="LIMITED">LIMITED</option>
              </select>
            </Field>
            <Field label="Discount %" hint="0 = regular price">
              <input type="number" min={0} max={90} value={editing.discountPct ?? 0} onChange={(e) => setEditing({ ...editing, discountPct: Math.min(90, Math.max(0, Number(e.target.value) || 0)) })} className="field" />
            </Field>
            <div className="flex items-end gap-6 pb-1">
              <Toggle checked={!!editing.featured} onChange={(v) => setEditing({ ...editing, featured: v })} label="Featured" />
              <Toggle checked={!!editing.trending} onChange={(v) => setEditing({ ...editing, trending: v })} label="Trending" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs text-neutral-500">Description</label>
              <textarea value={editing.desc} onChange={(e) => setEditing({ ...editing, desc: e.target.value })} rows={3} className="field resize-none" />
            </div>

            <div className="sm:col-span-2 border-t border-line pt-4">
              <h4 className="font-cond text-sm font-semibold uppercase tracking-widest text-zred">
                Product images <span className="ml-1 font-medium normal-case tracking-normal text-neutral-500">(browser-local gallery · max 6)</span>
              </h4>
              <div className="mt-3 flex flex-wrap items-start gap-3">
                {(editing.images ?? []).map((src, i) => (
                  <div key={i} className="relative h-20 w-20 border border-line bg-charcoal">
                    <img src={src} alt={`${editing.name} photo ${i + 1}`} className="h-full w-full object-cover" />
                    {i === 0 && <span className="absolute bottom-0 left-0 bg-zred px-1 text-[9px] font-bold uppercase text-white">Cover</span>}
                    <button onClick={() => removeImage(i)} className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center border border-line bg-ink text-neutral-300 hover:text-zred" aria-label="Remove photo"><X size={12} /></button>
                  </div>
                ))}
                <label className={cx('grid h-20 w-20 cursor-pointer place-items-center border border-dashed text-neutral-500 transition-colors hover:border-zred hover:text-zred', imgBusy && 'pointer-events-none opacity-50')}>
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addImages(e.target.files); e.currentTarget.value = '' }} />
                  <div className="text-center"><Upload size={16} className="mx-auto" /><span className="mt-1 block text-[9px] uppercase tracking-widest">Upload</span></div>
                </label>
              </div>
              <p className="mt-2 text-xs text-neutral-500">Photos appear on product cards, quick view and the product-page gallery. The first image is the cover — without photos the studio kit renders are used.</p>
            </div>

            <div className="sm:col-span-2 border-t border-line pt-4">
              <h4 className="font-cond text-sm font-semibold uppercase tracking-widest text-zred">Kit designer (live preview)</h4>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-[110px_1fr]">
                <div className="card p-3">
                  <ProductVisual product={editing} className="w-full" />
                </div>
                <div className="grid grid-cols-2 gap-3 content-start">
                  <div>
                    <label className="mb-1.5 block text-xs text-neutral-500">Primary color</label>
                    <input type="color" value={editing.kit.primary} onChange={(e) => setEditing({ ...editing, kit: { ...editing.kit, primary: e.target.value } })} className="h-10 w-full cursor-pointer border border-line bg-charcoal p-1" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-neutral-500">Secondary color</label>
                    <input type="color" value={editing.kit.secondary} onChange={(e) => setEditing({ ...editing, kit: { ...editing.kit, secondary: e.target.value } })} className="h-10 w-full cursor-pointer border border-line bg-charcoal p-1" />
                  </div>
                  <div className="col-span-2">
                    <label className="mb-1.5 block text-xs text-neutral-500">Pattern</label>
                    <div className="flex flex-wrap gap-2">
                      {PATTERNS.map((pt) => (
                        <button key={pt} onClick={() => setEditing({ ...editing, kit: { ...editing.kit, pattern: pt } })}
                          className={cx('border px-3 py-1.5 font-cond text-xs font-semibold uppercase tracking-wider', editing.kit.pattern === pt ? 'border-zred bg-zred text-white' : 'border-line text-neutral-400 hover:text-white')}>
                          {pt}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <label className="mb-1.5 block text-xs text-neutral-500">Sizes</label>
                    <div className="flex gap-2">
                      {SIZES.map((s) => (
                        <button key={s} onClick={() => setEditing({ ...editing, sizes: editing.sizes.includes(s) ? editing.sizes.filter((x) => x !== s) : [...editing.sizes, s] })}
                          className={cx('h-9 w-11 border font-cond text-xs font-semibold', editing.sizes.includes(s) ? 'border-zred bg-zred text-white' : 'border-line text-neutral-500')}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <h4 className="font-cond text-sm font-semibold uppercase tracking-widest text-zred">Stock per size</h4>
            {editing.sizeStock ? (
              <div className="mt-3 flex flex-wrap items-end gap-3">
                {editing.sizes.map((s) => (
                  <div key={s}>
                    <label className="mb-1 block text-[10px] uppercase tracking-widest text-neutral-500">{s}</label>
                    <input
                      type="number" min={0} value={editing.sizeStock?.[s] ?? 0}
                      onChange={(e) => setEditing({ ...editing, sizeStock: { ...editing.sizeStock, [s]: Math.max(0, Number(e.target.value) || 0) } })}
                      className="field !w-20 !py-1.5 text-center num-font"
                    />
                  </div>
                ))}
                <button onClick={() => setEditing({ ...editing, sizeStock: undefined })} className="btn btn-dark !py-2 text-xs">Stop per-size tracking</button>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <p className="text-xs text-neutral-500">Single pool of <b className="text-neutral-300">{editing.stock}</b> units. Enable per-size tracking to manage availability for each size individually.</p>
                <button
                  onClick={() => setEditing({ ...editing, sizeStock: Object.fromEntries(editing.sizes.map((s) => [s, editing.stock])) as Product['sizeStock'] })}
                  className="btn btn-dark !py-2 text-xs"
                >
                  Track stock per size
                </button>
              </div>
            )}
          </div>
          <div className="mt-6 flex gap-3">
            <button onClick={save} className="btn btn-red">{isNew ? 'Create product' : 'Save changes'}</button>
            <button onClick={() => setEditing(null)} className="btn btn-ghost">Cancel</button>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={!!confirming}
        onClose={() => setConfirming(null)}
        onConfirm={confirmDelete}
        title="Delete this product?"
        message={`“${confirming?.name ?? ''}” will be removed from the catalog and the storefront. This demo action cannot be undone.`}
        confirmLabel="Delete product"
      />

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={async () => { const r = await resetProducts(); toast(r.persisted ? 'Demo catalog restored' : 'Restored locally — store API unreachable', r.persisted ? 'ok' : 'warn'); setConfirmReset(false) }}
        title="Restore the demo catalog?"
        message="All catalog edits — created or changed products, here and in the store database — will be discarded and the shipped demo catalog restored."
        confirmLabel="Restore catalog"
      />
    </div>
  )
}
