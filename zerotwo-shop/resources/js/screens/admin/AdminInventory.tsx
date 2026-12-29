import {  useMemo, useState  } from 'react'
import { Search, PackagePlus, Boxes } from 'lucide-react'
import { useStore } from '../../lib/store'
import { bdt, cx, discountedBase } from '../../lib/utils'
import ProductVisual from '../../components/ProductVisual'
import { PageHead, TH, TD, TableWrap, EmptyState, EmptyRow } from './ui'

export default function AdminInventory() {
  const { products, upsertProduct, settings, toast } = useStore()
  const [q, setQ] = useState('')
  const [only, setOnly] = useState<'all' | 'low'>('all')
  const [edits, setEdits] = useState<Record<string, number>>({})

  const list = useMemo(() => {
    let l = products
    const s = q.toLowerCase()
    if (s) l = l.filter((p) => (p.name + p.team).toLowerCase().includes(s))
    if (only === 'low') l = l.filter((p) => p.stock <= settings.lowStockThreshold)
    return l
  }, [products, q, only, settings.lowStockThreshold])

  const commit = () => {
    const changed = Object.entries(edits)
    for (const [id, stock] of changed) {
      const p = products.find((x) => x.id === id)
      if (p) upsertProduct({ ...p, stock: Math.max(0, stock) })
    }
    setEdits({})
    toast(`Restocked ${changed.length} product(s)`)
  }

  return (
    <div className="space-y-6">
      <PageHead title="Inventory Management" sub={`${products.length} SKUs tracked · low-stock threshold ${settings.lowStockThreshold} units`} />

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-52">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search stock…" className="field !pl-10" />
        </div>
        <div className="flex border border-line">
          {(['all', 'low'] as const).map((t) => (
            <button key={t} onClick={() => setOnly(t)}
              className={cx('px-5 py-2.5 font-cond text-xs font-semibold uppercase tracking-widest', only === t ? 'bg-zred text-white' : 'text-neutral-400 hover:text-white')}>
              {t === 'all' ? 'All items' : 'Low stock'}
            </button>
          ))}
        </div>
        {Object.keys(edits).length > 0 && (
          <button onClick={commit} className="btn btn-red !py-2.5"><PackagePlus size={15} /> Apply {Object.keys(edits).length} restock(s)</button>
        )}
      </div>

      <TableWrap sticky>
        <thead>
          <tr className="border-b border-line"><TH>Product</TH><TH>Collection</TH><TH>Current stock</TH><TH>Status</TH><TH>Base price</TH><TH>Stock value</TH></tr>
        </thead>
        <tbody>
          {list.length === 0 && (
            <EmptyRow colSpan={6}>
              <EmptyState icon={Boxes} compact title={only === 'low' ? 'No low-stock products' : 'No products match'}
                desc={only === 'low' ? `Everything is above the ${settings.lowStockThreshold}-unit threshold.` : 'Try a different search term.'} />
            </EmptyRow>
          )}
          {list.slice(0, 60).map((p) => {
            const stock = edits[p.id] ?? p.stock
            return (
              <tr key={p.id} className="border-b border-line/50 hover:bg-panel/50">
                <TD>
                  <div className="flex items-center gap-3">
                    <span className="h-11 w-9 shrink-0 overflow-hidden bg-charcoal"><ProductVisual product={p} className="h-full w-full" /></span>
                    <div>
                      <div className="font-cond font-semibold uppercase tracking-wide text-white">{p.name}</div>
                      <div className="text-xs text-neutral-500">{p.team}</div>
                    </div>
                  </div>
                </TD>
                <TD><span className="chip bg-white/5">{p.category}</span></TD>
                <TD>
                  <input
                    type="number" min={0} value={stock}
                    onChange={(e) => setEdits({ ...edits, [p.id]: Number(e.target.value) })}
                    className="field !w-20 !py-1.5 text-center num-font"
                  />
                </TD>
                <TD>
                  <span className={cx('chip', stock === 0 ? 'bg-zred text-white' : stock <= settings.lowStockThreshold ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/15 text-emerald-400')}>
                    {stock === 0 ? 'Out of stock' : stock <= settings.lowStockThreshold ? 'Low' : 'Healthy'}
                  </span>
                </TD>
                <TD className="num-font">
                  {p.discountPct ? (
                    <span className="inline-flex items-baseline gap-2">
                      <span className="text-zred">{bdt(discountedBase(p))}</span>
                      <span className="text-xs text-neutral-500 line-through">{bdt(p.basePrice)}</span>
                      <span className="chip bg-emerald-500/15 text-emerald-400">-{p.discountPct}%</span>
                    </span>
                  ) : bdt(p.basePrice)}
                </TD>
                <TD className="num-font text-neutral-400">{bdt(stock * discountedBase(p))}</TD>
              </tr>
            )
          })}
        </tbody>
      </TableWrap>
    </div>
  )
}
