import React, { useState } from 'react'
import { MapPin, Plus, Trash2, Star } from 'lucide-react'
import { useStore } from '../../lib/store'
import { cx } from '../../lib/utils'
import { ConfirmDialog, EmptyState } from '../../components/ui'

const BLANK = { label: 'Home', name: '', phone: '', line1: '', area: '', city: 'Dhaka', postcode: '1212' }

export default function Addresses() {
  const { session, addAddress, deleteAddress, setDefaultAddress, toast } = useStore()
  const [form, setForm] = useState({ ...BLANK, name: session!.name, phone: session!.phone })
  const [show, setShow] = useState(false)
  const [confirming, setConfirming] = useState<string | null>(null)
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.phone || !form.line1 || !form.area) { toast('Fill name, phone, street and area', 'warn'); return }
    addAddress(form)
    setForm({ ...BLANK, name: session!.name, phone: session!.phone })
    setShow(false)
    toast('Address added')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl">ADDRESS BOOK</h2>
          <p className="mt-1 text-sm text-neutral-400">Saved delivery addresses.</p>
        </div>
        <button onClick={() => setShow(!show)} className="btn btn-red !py-2.5"><Plus size={15} /> New address</button>
      </div>

      {show && (
        <form onSubmit={save} className="card grid gap-4 border-zred/50 p-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs text-neutral-500">Label</label>
            <input value={form.label} onChange={(e) => set({ label: e.target.value })} className="field" placeholder="Home / Office" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-neutral-500">Recipient name</label>
            <input value={form.name} onChange={(e) => set({ name: e.target.value })} className="field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-neutral-500">Phone</label>
            <input value={form.phone} onChange={(e) => set({ phone: e.target.value })} className="field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-neutral-500">Street address</label>
            <input value={form.line1} onChange={(e) => set({ line1: e.target.value })} className="field" placeholder="House / Road / Block" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-neutral-500">Area</label>
            <input value={form.area} onChange={(e) => set({ area: e.target.value })} className="field" placeholder="Banani" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs text-neutral-500">City</label>
              <input value={form.city} onChange={(e) => set({ city: e.target.value })} className="field" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-neutral-500">Postcode</label>
              <input value={form.postcode} onChange={(e) => set({ postcode: e.target.value })} className="field" />
            </div>
          </div>
          <div className="sm:col-span-2">
            <button className="btn btn-red">Save address</button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {session!.addresses.length === 0 && (
          <div className="card col-span-2">
            <EmptyState compact title="No addresses saved yet" desc="Add a delivery address so checkout is one click faster."
              action={<button onClick={() => setShow(true)} className="btn btn-red !py-2">Add address</button>} />
          </div>
        )}
        {session!.addresses.map((a) => (
          <div key={a.id} className={cx('card relative p-5', a.isDefault && 'border-zred/60')}>
            {a.isDefault && <span className="chip absolute right-4 top-4 bg-zred/15 text-zred">Default</span>}
            <div className="flex items-center gap-2 font-cond font-semibold uppercase tracking-wider">
              <MapPin size={15} className="text-zred" /> {a.label}
            </div>
            <div className="mt-3 text-sm leading-relaxed text-neutral-300">
              {a.name}<br />
              {a.line1}, {a.area}<br />
              {a.city} {a.postcode}<br />
              {a.phone}
            </div>
            <div className="mt-4 flex gap-3">
              {!a.isDefault && (
                <button onClick={() => { setDefaultAddress(a.id); toast('Default address updated') }} className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-white">
                  <Star size={12} /> Make default
                </button>
              )}
              <button onClick={() => setConfirming(a.id)} className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-zred">
                <Trash2 size={12} /> Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={!!confirming}
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          if (!confirming) return
          deleteAddress(confirming)
          toast('Address removed')
          setConfirming(null)
        }}
        title="Remove this address?"
        message="The saved address will be deleted from your address book. Orders already placed keep their delivery details."
        confirmLabel="Remove address"
      />
    </div>
  )
}
