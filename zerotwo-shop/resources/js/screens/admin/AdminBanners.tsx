import {  useState  } from 'react'
import { Plus, Pencil, Trash2, Megaphone } from 'lucide-react'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/utils'
import { Modal, PageHead, Toggle } from './ui'
import type { Banner } from '../../lib/types'

export default function AdminBanners() {
  const { banners, saveBanner, deleteBanner, toast, addLog } = useStore()
  const [editing, setEditing] = useState<Banner | null>(null)
  const [isNew, setIsNew] = useState(false)

  const blank = (slot: Banner['slot']): Banner => ({ id: uid('b-'), slot, title: '', subtitle: '', active: true })

  const save = () => {
    if (!editing!.title.trim()) { toast('Title is required', 'warn'); return }
    saveBanner(editing!)
    addLog('banner.save', `${editing!.slot}: ${editing!.title.slice(0, 40)}`)
    setEditing(null)
    toast(isNew ? 'Banner created' : 'Banner updated — live on storefront')
  }

  const slots: { id: Banner['slot']; label: string; desc: string }[] = [
    { id: 'announcement', label: 'Announcement ticker', desc: 'Rotating top-bar messages shown on every storefront page.' },
    { id: 'hero', label: 'Homepage hero', desc: 'Headline & subheading of the main campaign hero.' },
    { id: 'promo', label: 'Promo campaign', desc: 'Cricket World Cup campaign banner copy on the homepage.' },
  ]

  return (
    <div className="space-y-8">
      <PageHead title="Banners & Homepage Management" sub="Edits apply instantly to the live storefront." />

      {slots.map((slot) => {
        const items = banners.filter((b) => b.slot === slot.id)
        return (
          <div key={slot.id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl">{slot.label}</h2>
                <p className="mt-0.5 text-sm text-neutral-400">{slot.desc}</p>
              </div>
              <button onClick={() => { setEditing(blank(slot.id)); setIsNew(true) }} className="btn btn-dark !py-2.5"><Plus size={14} /> Add</button>
            </div>
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {items.length === 0 && <p className="card p-4 text-sm text-neutral-500">No {slot.id} content configured.</p>}
              {items.map((b) => (
                <div key={b.id} className={b.active ? 'card p-5' : 'card p-5 opacity-50'}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <span className="chip bg-zred/15 text-zred">{b.slot}</span>
                      <div className="mt-2 font-cond font-semibold uppercase tracking-wide text-white">{b.title}</div>
                      {b.subtitle && <div className="mt-1 text-sm text-neutral-400">{b.subtitle}</div>}
                    </div>
                    <Toggle checked={b.active} onChange={(v) => saveBanner({ ...b, active: v })} />
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button onClick={() => { setEditing({ ...b }); setIsNew(false) }} className="chip bg-white/5 text-neutral-300 hover:bg-white/15"><Pencil size={12} /> Edit</button>
                    <button onClick={() => { deleteBanner(b.id); toast('Banner deleted') }} className="chip bg-white/5 text-neutral-300 hover:bg-zred"><Trash2 size={12} /> Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}

      {editing && (
        <Modal open onClose={() => setEditing(null)} title={`${isNew ? 'New' : 'Edit'} ${editing.slot} content`}>
          <div className="grid gap-4">
            <div>
              <label className="mb-1.5 block text-xs text-neutral-500">Slot</label>
              <select value={editing.slot} onChange={(e) => setEditing({ ...editing, slot: e.target.value as Banner['slot'] })} className="field">
                <option value="announcement">Announcement ticker</option>
                <option value="hero">Homepage hero</option>
                <option value="promo">Promo campaign</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-neutral-500">Title / headline</label>
              <input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="field" />
            </div>
            {editing.slot !== 'announcement' && (
              <div>
                <label className="mb-1.5 block text-xs text-neutral-500">Subtitle</label>
                <textarea value={editing.subtitle ?? ''} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} rows={2} className="field resize-none" />
              </div>
            )}
            {editing.slot === 'promo' && (
              <div>
                <label className="mb-1.5 block text-xs text-neutral-500">Link</label>
                <input value={editing.link ?? ''} onChange={(e) => setEditing({ ...editing, link: e.target.value })} className="field" placeholder="/shop/cricket" />
              </div>
            )}
            <Toggle checked={editing.active} onChange={(v) => setEditing({ ...editing, active: v })} label="Visible on storefront" />
            <div className="flex items-center gap-2 text-xs text-neutral-500">
              <Megaphone size={13} className="text-zred" /> Announcement titles appear in the scrolling top ticker.
            </div>
            <div className="flex gap-3">
              <button onClick={save} className="btn btn-red">{isNew ? 'Create' : 'Save'}</button>
              <button onClick={() => setEditing(null)} className="btn btn-ghost">Cancel</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
