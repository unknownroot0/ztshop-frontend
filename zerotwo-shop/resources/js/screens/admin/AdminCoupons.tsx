import {  useState  } from 'react'
import { Plus, Pencil, Trash2, TicketX } from 'lucide-react'
import { useStore } from '../../lib/store'
import { bdt, cx, uid } from '../../lib/utils'
import { Modal, PageHead, TH, TD, TableWrap, Toggle, ConfirmDialog, EmptyState, EmptyRow, Field } from './ui'
import type { Coupon, LogChange } from '../../lib/types'

export default function AdminCoupons() {
  const { coupons, saveCoupon, deleteCoupon, toast, addLog } = useStore()
  const [editing, setEditing] = useState<Coupon | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [confirming, setConfirming] = useState<Coupon | null>(null)
  const [errors, setErrors] = useState<{ code?: string; value?: string }>({})

  const blank = (): Coupon => ({ id: uid('c-'), code: '', kind: 'percent', value: 10, minOrder: 1500, active: true, uses: 0 })

  const save = async () => {
    const errs: typeof errors = {}
    if (!editing!.code.trim()) errs.code = 'Coupon code is required.'
    if (editing!.kind !== 'shipping' && (!Number.isFinite(editing!.value) || editing!.value <= 0)) errs.value = 'Value must be greater than zero.'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    const code = editing!.code.toUpperCase().trim()
    const before = coupons.find((c) => c.id === editing!.id)
    const changes: LogChange[] = []
    if (before) {
      if (before.code !== code) changes.push({ field: 'Code', from: before.code, to: code })
      if (before.kind !== editing!.kind) changes.push({ field: 'Kind', from: before.kind, to: editing!.kind })
      if (before.value !== editing!.value) changes.push({ field: 'Value', from: before.value, to: editing!.value })
      if (before.minOrder !== editing!.minOrder) changes.push({ field: 'Min order (৳)', from: before.minOrder, to: editing!.minOrder })
      if (before.active !== editing!.active) changes.push({ field: 'Active', from: before.active ? 'On' : 'Off', to: editing!.active ? 'On' : 'Off' })
    }
    /* Phase 4 — coupons persist through the controller (unique codes enforced server-side) */
    const res = await saveCoupon({ ...editing!, code })
    if (!res.ok) {
      toast(res.error ?? 'The store rejected this coupon', 'warn')
      return
    }
    addLog('coupon.save', `${code} (${editing!.kind})`, {
      target: code,
      severity: before ? 'info' : 'success',
      changes,
      meta: { kind: editing!.kind, value: editing!.value, minOrder: editing!.minOrder },
    })
    setEditing(null)
    toast(res.persisted ? (isNew ? 'Coupon created' : 'Coupon updated') : 'Saved in this browser — store API unreachable', res.persisted ? 'ok' : 'warn')
  }

  const confirmDelete = async () => {
    if (!confirming) return
    await deleteCoupon(confirming.id)
    addLog('coupon.delete', `Deleted coupon ${confirming.code}`, { target: confirming.code, severity: 'critical' })
    toast(`Coupon ${confirming.code} deleted`)
    setConfirming(null)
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
          {coupons.length === 0 && (
            <EmptyRow colSpan={7}>
              <EmptyState icon={TicketX} compact title="No coupons yet" desc="Create a discount code to run promotions in the storefront."
                action={<button onClick={() => { setEditing(blank()); setIsNew(true) }} className="btn btn-red !py-2">New coupon</button>} />
            </EmptyRow>
          )}
          {coupons.map((c) => (
            <tr key={c.id} className="border-b border-line/50 hover:bg-panel/50">
              <TD><span className="num-font text-lg text-zred">{c.code}</span></TD>
              <TD>{KIND_LABEL[c.kind]}</TD>
              <TD className="num-font">{c.kind === 'percent' ? `${c.value}%` : c.kind === 'fixed' ? bdt(c.value) : '—'}</TD>
              <TD className="num-font">{bdt(c.minOrder)}</TD>
              <TD>{c.uses}×</TD>
              <TD>
                <Toggle checked={c.active} onChange={async (v) => { const r = await saveCoupon({ ...c, active: v }); if (!r.ok) toast(r.error ?? 'Update rejected', 'warn') }} />
              </TD>
              <TD>
                <div className="flex justify-end gap-1.5">
                  <button onClick={() => { setEditing({ ...c }); setIsNew(false) }} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-white" aria-label="Edit"><Pencil size={14} /></button>
                  <button onClick={() => setConfirming(c)} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-zred" aria-label="Delete"><Trash2 size={14} /></button>
                </div>
              </TD>
            </tr>
          ))}
        </tbody>
      </TableWrap>

      {editing && (
        <Modal open onClose={() => setEditing(null)} title={isNew ? 'New Coupon' : 'Edit Coupon'}>
          <div className="grid gap-4">
            <Field label="Code" required error={errors.code} hint="customers type this at checkout">
              <input value={editing.code} onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })} className="field font-display tracking-widest" placeholder="ZT10" />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Type">
                <select value={editing.kind} onChange={(e) => setEditing({ ...editing, kind: e.target.value as Coupon['kind'] })} className="field">
                  <option value="percent">Percent off</option>
                  <option value="fixed">Fixed ৳ off</option>
                  <option value="shipping">Free shipping</option>
                </select>
              </Field>
              <Field label={`Value ${editing.kind !== 'shipping' ? (editing.kind === 'percent' ? '(%)' : '(৳)') : ''}`} error={errors.value}>
                <input type="number" value={editing.value} onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) })} disabled={editing.kind === 'shipping'} className={cx('field', editing.kind === 'shipping' && 'opacity-40')} />
              </Field>
            </div>
            <Field label="Minimum order (৳)">
              <input type="number" value={editing.minOrder} onChange={(e) => setEditing({ ...editing, minOrder: Number(e.target.value) })} className="field" />
            </Field>
            <Toggle checked={editing.active} onChange={(v) => setEditing({ ...editing, active: v })} label="Coupon is active" />
            <div className="flex gap-3 pt-2">
              <button onClick={save} className="btn btn-red">{isNew ? 'Create' : 'Save'}</button>
              <button onClick={() => setEditing(null)} className="btn btn-ghost">Cancel</button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={!!confirming}
        onClose={() => setConfirming(null)}
        onConfirm={confirmDelete}
        title="Delete this coupon?"
        message={`Coupon “${confirming?.code ?? ''}” will stop working immediately at cart and checkout. This action cannot be undone.`}
        confirmLabel="Delete coupon"
      />
    </div>
  )
}
