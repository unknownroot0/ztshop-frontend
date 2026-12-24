import {  useState  } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { useStore } from '../../lib/store'
import { bdt, cx, uid } from '../../lib/utils'
import { Modal, PageHead, TH, TD, TableWrap, Toggle } from './ui'
import type { Coupon } from '../../lib/types'

export default function AdminCoupons() {
  const { coupons, saveCoupon, deleteCoupon, toast, addLog } = useStore()
  const [editing, setEditing] = useState<Coupon | null>(null)
  const [isNew, setIsNew] = useState(false)

  const blank = (): Coupon => ({ id: uid('c-'), code: '', kind: 'percent', value: 10, minOrder: 1500, active: true, uses: 0 })

  const save = () => {
    if (!editing!.code.trim()) { toast('Coupon code is required', 'warn'); return }
    saveCoupon({ ...editing!, code: editing!.code.toUpperCase().trim() })
    addLog('coupon.save', `${editing!.code.toUpperCase()} (${editing!.kind})`)
    setEditing(null)
    toast(isNew ? 'Coupon created' : 'Coupon updated')
  }

  const KIND_LABEL: Record<string, string> = { percent: 'Percent off', fixed: 'Fixed ৳ off', shipping: 'Free shipping' }

  return (
    <div className="space-y-6">
      <PageHead
        title="Coupon Management"
        sub="Discount codes applied at cart and checkout."
        action={<button onClick={() => { setEditing(blank()); setIsNew(true) }} className="btn btn-red !py-2.5"><Plus size={15} /> New coupon</button>}
      />

      <TableWrap>
        <thead>
          <tr className="border-b border-line"><TH>Code</TH><TH>Type</TH><TH>Value</TH><TH>Min order</TH><TH>Uses</TH><TH>Active</TH><TH></TH></tr>
        </thead>
        <tbody>
          {coupons.map((c) => (
            <tr key={c.id} className="border-b border-line/50 hover:bg-panel/50">
              <TD><span className="num-font text-lg text-zred">{c.code}</span></TD>
              <TD>{KIND_LABEL[c.kind]}</TD>
              <TD className="num-font">{c.kind === 'percent' ? `${c.value}%` : c.kind === 'fixed' ? bdt(c.value) : '—'}</TD>
              <TD className="num-font">{bdt(c.minOrder)}</TD>
              <TD>{c.uses}×</TD>
              <TD>
                <Toggle checked={c.active} onChange={(v) => saveCoupon({ ...c, active: v })} />
              </TD>
              <TD>
                <div className="flex justify-end gap-1.5">
                  <button onClick={() => { setEditing({ ...c }); setIsNew(false) }} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-white" aria-label="Edit"><Pencil size={14} /></button>
                  <button onClick={() => { deleteCoupon(c.id); toast('Coupon deleted') }} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-zred" aria-label="Delete"><Trash2 size={14} /></button>
                </div>
              </TD>
            </tr>
          ))}
        </tbody>
      </TableWrap>

      {editing && (
        <Modal open onClose={() => setEditing(null)} title={isNew ? 'New Coupon' : 'Edit Coupon'}>
          <div className="grid gap-4">
            <div>
              <label className="mb-1.5 block text-xs text-neutral-500">Code</label>
              <input value={editing.code} onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })} className="field font-display tracking-widest" placeholder="ZT10" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs text-neutral-500">Type</label>
                <select value={editing.kind} onChange={(e) => setEditing({ ...editing, kind: e.target.value as Coupon['kind'] })} className="field">
                  <option value="percent">Percent off</option>
                  <option value="fixed">Fixed ৳ off</option>
                  <option value="shipping">Free shipping</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-neutral-500">Value {editing.kind !== 'shipping' ? (editing.kind === 'percent' ? '(%)' : '(৳)') : ''}</label>
                <input type="number" value={editing.value} onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) })} disabled={editing.kind === 'shipping'} className={cx('field', editing.kind === 'shipping' && 'opacity-40')} />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-neutral-500">Minimum order (৳)</label>
              <input type="number" value={editing.minOrder} onChange={(e) => setEditing({ ...editing, minOrder: Number(e.target.value) })} className="field" />
            </div>
            <Toggle checked={editing.active} onChange={(v) => setEditing({ ...editing, active: v })} label="Coupon is active" />
            <div className="flex gap-3 pt-2">
              <button onClick={save} className="btn btn-red">{isNew ? 'Create' : 'Save'}</button>
              <button onClick={() => setEditing(null)} className="btn btn-ghost">Cancel</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
