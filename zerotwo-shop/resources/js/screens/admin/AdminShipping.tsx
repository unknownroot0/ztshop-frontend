import {  useState  } from 'react'
import { Save, Truck, RotateCcw, Plus, Pencil, Trash2, Info } from 'lucide-react'
import { useStore } from '../../lib/store'
import { bdt, uid } from '../../lib/utils'
import { PageHead, TH, TD, TableWrap, Modal, Field, Toggle, ConfirmDialog, EmptyState } from './ui'
import type { LogChange, ShipZone } from '../../lib/types'

export default function AdminShipping() {
  const { settings, updateSettings, toast, addLog, shipZones, saveShipZone, deleteShipZone } = useStore()
  const [flat, setFlat] = useState({ dhaka: settings.shipDhaka, outside: settings.shipOutside, free: settings.freeShipOver })
  const dirty = flat.dhaka !== settings.shipDhaka || flat.outside !== settings.shipOutside || flat.free !== settings.freeShipOver
  const [editing, setEditing] = useState<ShipZone | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [confirming, setConfirming] = useState<ShipZone | null>(null)

  const save = () => {
    const changes: LogChange[] = []
    if (flat.dhaka !== settings.shipDhaka) changes.push({ field: 'Dhaka fee (৳)', from: settings.shipDhaka, to: flat.dhaka })
    if (flat.outside !== settings.shipOutside) changes.push({ field: 'Outside Dhaka fee (৳)', from: settings.shipOutside, to: flat.outside })
    if (flat.free !== settings.freeShipOver) changes.push({ field: 'Free shipping over (৳)', from: settings.freeShipOver, to: flat.free })
    updateSettings({ shipDhaka: flat.dhaka, shipOutside: flat.outside, freeShipOver: flat.free })
    addLog('shipping.update', `Dhaka ৳${flat.dhaka}, outside ৳${flat.outside}, free over ৳${flat.free}`, {
      target: 'Flat rates',
      severity: changes.some((c) => (c.to as number) > (c.from as number)) ? 'warning' : 'info',
      changes,
    })
    toast('Shipping rates saved — checkout updated')
  }

  const saveZone = () => {
    if (!editing!.zone.trim()) { toast('Zone name is required', 'warn'); return }
    const before = shipZones.find((z) => z.id === editing!.id)
    const changes: LogChange[] = []
    if (before) {
      if (before.zone !== editing!.zone) changes.push({ field: 'Zone', from: before.zone, to: editing!.zone })
      if (before.fee !== editing!.fee) changes.push({ field: 'Fee (৳)', from: before.fee, to: editing!.fee })
      if (before.time !== editing!.time) changes.push({ field: 'Delivery time', from: before.time, to: editing!.time })
      if (before.areas !== editing!.areas) changes.push({ field: 'Areas', from: before.areas, to: editing!.areas })
      if (before.courier !== editing!.courier) changes.push({ field: 'Courier', from: before.courier, to: editing!.courier })
      if (before.active !== editing!.active) changes.push({ field: 'Active', from: before.active ? 'On' : 'Off', to: editing!.active ? 'On' : 'Off' })
    }
    saveShipZone(editing!)
    addLog('shipping.zone', `${editing!.zone} — ৳${editing!.fee}, ${editing!.time}`, {
      target: editing!.zone,
      severity: before ? 'info' : 'success',
      changes,
    })
    setEditing(null)
    toast(isNew ? 'Zone added — checkout lists it immediately' : 'Zone updated')
  }

  const confirmDelete = () => {
    if (!confirming) return
    deleteShipZone(confirming.id)
    addLog('shipping.zone_delete', `Deleted zone ${confirming.zone}`, { target: confirming.zone, severity: 'critical' })
    toast('Zone removed from checkout')
    setConfirming(null)
  }

  const activeZones = shipZones.filter((z) => z.active)

  return (
    <div className="space-y-8">
      <PageHead
        title="Shipping Management"
        sub="Flat rates plus the delivery-zone matrix — customers pick a zone at checkout and pay its fee."
        action={
          <div className="flex gap-2">
            <button onClick={() => setFlat({ dhaka: settings.shipDhaka, outside: settings.shipOutside, free: settings.freeShipOver })} disabled={!dirty} className="btn btn-dark !py-2.5"><RotateCcw size={14} /> Discard</button>
            <button onClick={save} disabled={!dirty} className="btn btn-red !py-2.5"><Save size={14} /> Save rates</button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['dhaka', 'Inside Dhaka (৳)', 'Fallback flat rate used by the demo cart summary.'],
          ['outside', 'Outside Dhaka (৳)', 'Fallback flat rate for other divisions.'],
          ['free', 'Free shipping over (৳)', 'Orders above this subtotal ship free everywhere.'],
        ].map(([key, label, desc]) => (
          <div key={key} className="card p-5">
            <label className="font-cond text-sm font-semibold uppercase tracking-wider">{label}</label>
            <p className="mt-1 text-xs text-neutral-500">{desc}</p>
            <div className="mt-4 flex items-center gap-2">
              <span className="num-font text-xl text-zred">৳</span>
              <input type="number" min={0} value={flat[key as keyof typeof flat]}
                onChange={(e) => setFlat({ ...flat, [key]: Math.max(0, Number(e.target.value)) })}
                className="field !py-2.5 num-font" />
            </div>
          </div>
        ))}
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl flex items-center gap-2"><Truck size={18} className="text-zred" /> DELIVERY ZONES</h2>
            <p className="mt-0.5 text-sm text-neutral-400">{activeZones.length} active zones — checkout step 2 lists exactly these options with their fee and delivery estimate.</p>
          </div>
          <button onClick={() => { setEditing({ id: uid('z-'), zone: '', areas: '', fee: 130, time: '2–3 days', courier: 'Steadfast', active: true }); setIsNew(true) }} className="btn btn-red !py-2.5"><Plus size={14} /> Add zone</button>
        </div>
        <div className="mt-4">
          <TableWrap>
            <thead>
              <tr className="border-b border-line"><TH>Zone</TH><TH>Coverage</TH><TH>Fee</TH><TH>Time</TH><TH>Courier</TH><TH>Active</TH><TH></TH></tr>
            </thead>
            <tbody>
              {shipZones.length === 0 && (
                <tr><TD colSpan={7}><EmptyState icon={Truck} compact title="No zones" desc="Add delivery zones so customers can choose a shipping method." /></TD></tr>
              )}
              {shipZones.map((z) => (
                <tr key={z.id} className={`border-b border-line/50 hover:bg-panel/50 ${z.active ? '' : 'opacity-50'}`}>
                  <TD className="font-cond font-semibold uppercase tracking-wide text-white">{z.zone}</TD>
                  <TD className="text-neutral-400">{z.areas}</TD>
                  <TD className="num-font">{bdt(z.fee)}</TD>
                  <TD>{z.time}</TD>
                  <TD className="text-neutral-400">{z.courier}</TD>
                  <TD><Toggle checked={z.active} onChange={(v) => { saveShipZone({ ...z, active: v }); addLog('shipping.zone', `${z.zone} ${v ? 'activated' : 'hidden'}`) }} /></TD>
                  <TD className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <button onClick={() => { setEditing({ ...z }); setIsNew(false) }} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-white" aria-label="Edit zone"><Pencil size={13} /></button>
                      <button onClick={() => setConfirming(z)} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-zred" aria-label="Delete zone"><Trash2 size={13} /></button>
                    </div>
                  </TD>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        </div>
        <p className="mt-4 flex items-start gap-2 border border-dashed border-zred/40 bg-zred/5 p-3 text-xs text-neutral-400">
          <Info size={14} className="mt-0.5 shrink-0 text-zred" />
          The checkout shipping fee always comes from the selected zone; the free-shipping threshold overrides it to ৳0 for large carts. Orders record the chosen zone name for the courier sheet.
        </p>
      </div>

      {editing && (
        <Modal open onClose={() => setEditing(null)} title={`${isNew ? 'New' : 'Edit'} delivery zone`}>
          <div className="grid gap-4">
            <Field label="Zone name" required>
              <input value={editing.zone} onChange={(e) => setEditing({ ...editing, zone: e.target.value })} className="field" placeholder="Chattogram Division" />
            </Field>
            <Field label="Coverage areas" hint="shown as the zone description">
              <input value={editing.areas} onChange={(e) => setEditing({ ...editing, areas: e.target.value })} className="field" placeholder="Ctg City, Cox's Bazar, Cumilla" />
            </Field>
            <div className="grid grid-cols-3 gap-4">
              <Field label="Fee (৳)">
                <input type="number" min={0} value={editing.fee} onChange={(e) => setEditing({ ...editing, fee: Math.max(0, Number(e.target.value)) })} className="field num-font" />
              </Field>
              <Field label="Delivery time">
                <input value={editing.time} onChange={(e) => setEditing({ ...editing, time: e.target.value })} className="field" placeholder="2–3 days" />
              </Field>
              <Field label="Courier">
                <input value={editing.courier} onChange={(e) => setEditing({ ...editing, courier: e.target.value })} className="field" placeholder="Steadfast" />
              </Field>
            </div>
            <Toggle checked={editing.active} onChange={(v) => setEditing({ ...editing, active: v })} label="Offered at checkout" />
            <div className="flex gap-3">
              <button onClick={saveZone} className="btn btn-red">{isNew ? 'Add zone' : 'Save zone'}</button>
              <button onClick={() => setEditing(null)} className="btn btn-ghost">Cancel</button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={!!confirming}
        onClose={() => setConfirming(null)}
        onConfirm={confirmDelete}
        title="Delete this shipping zone?"
        message={`“${confirming?.zone ?? ''}” disappears from the checkout shipping step immediately.`}
        confirmLabel="Delete zone"
      />
    </div>
  )
}
