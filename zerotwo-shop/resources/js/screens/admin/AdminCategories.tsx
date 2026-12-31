import {  useState  } from 'react'
import { Pencil, Save } from 'lucide-react'
import { useStore } from '../../lib/store'
import { bdt } from '../../lib/utils'
import ProductVisual from '../../components/ProductVisual'
import { PageHead, TH, TD, TableWrap } from './ui'

export default function AdminCategories() {
  const { products, categories, renameTeam, toast } = useStore()
  const [renaming, setRenaming] = useState<string | null>(null)
  const [newName, setNewName] = useState('')

  const teams = Array.from(new Set(products.filter((p) => p.category === 'club' || p.category === 'national' || p.category === 'cricket').map((p) => p.team)))

  const rename = async (oldName: string) => {
    /* Phase 4 — the server propagates the rename to every product row */
    const res = await renameTeam(oldName, newName)
    if (!res.ok) {
      toast(res.error ?? 'Rename rejected by the store', 'warn')
      return
    }
    setRenaming(null)
    toast(res.persisted
      ? `Renamed “${oldName}” → “${newName}” on ${res.updated ?? 0} product(s)`
      : `Renamed locally — store API unreachable`)
  }

  return (
    <div className="space-y-8">
      <PageHead title="Categories & Teams" sub="Collections, clubs and national/cricket teams — renames propagate to all products." />

      {/* categories */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {categories.map((c) => {
          const items = products.filter((p) => p.category === c.id)
          return (
            <div key={c.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-cond text-lg font-bold uppercase tracking-wide">{c.name}</h3>
                  <p className="mt-0.5 text-xs text-neutral-500">{c.tagline}</p>
                </div>
                <span className="num-font text-3xl text-zred">{items.length}</span>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-neutral-400">
                <span>Stock units: <b className="text-white">{items.reduce((s, p) => s + p.stock, 0)}</b></span>
                <span>Base value: <b className="text-white">{bdt(items.reduce((s, p) => s + p.basePrice, 0))}</b></span>
              </div>
              <div className="mt-4 flex gap-2">
                {items.slice(0, 5).map((p) => (
                  <span key={p.id} className="h-12 w-10 overflow-hidden border border-line"><ProductVisual product={p} className="h-full w-full" /></span>
                ))}
                {items.length > 5 && <span className="grid h-12 w-10 place-items-center bg-panel2 text-[10px] text-neutral-400">+{items.length - 5}</span>}
              </div>
            </div>
          )
        })}
      </div>

      {/* teams table */}
      <div>
        <h2 className="font-display text-xl">TEAMS & CLUBS</h2>
        <p className="mt-1 text-sm text-neutral-400">Rename a team to update every jersey of that club/nation in the store.</p>
        <div className="mt-4">
          <TableWrap>
            <thead>
              <tr className="border-b border-line"><TH>Team</TH><TH>Products</TH><TH>Kits preview</TH><TH>Rename</TH></tr>
            </thead>
            <tbody>
              {teams.map((t) => {
                const items = products.filter((p) => p.team === t)
                return (
                  <tr key={t} className="border-b border-line/50 hover:bg-panel/50">
                    <TD className="font-cond font-semibold uppercase tracking-wide text-white">{t}</TD>
                    <TD>{items.length} kit(s) · {bdt(items[0]?.basePrice ?? 0)} base</TD>
                    <TD>
                      <div className="flex gap-1.5">
                        {items.slice(0, 4).map((p) => <span key={p.id} className="h-9 w-8 overflow-hidden border border-line"><ProductVisual product={p} className="h-full w-full" /></span>)}
                      </div>
                    </TD>
                    <TD>
                      {renaming === t ? (
                        <div className="flex items-center gap-2">
                          <input value={newName} onChange={(e) => setNewName(e.target.value)} className="field !w-40 !py-1.5" autoFocus />
                          <button onClick={() => rename(t)} className="grid h-8 w-8 place-items-center border border-zred bg-zred text-white" aria-label="Save"><Save size={14} /></button>
                        </div>
                      ) : (
                        <button onClick={() => { setRenaming(t); setNewName(t) }} className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white"><Pencil size={13} /> Rename</button>
                      )}
                    </TD>
                  </tr>
                )
              })}
            </tbody>
          </TableWrap>
        </div>
      </div>
    </div>
  )
}
