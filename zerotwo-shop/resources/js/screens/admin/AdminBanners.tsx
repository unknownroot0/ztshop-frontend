import React, {  useState  } from 'react'
import { Plus, Pencil, Trash2, Megaphone, ImageOff, Navigation, Quote, LayoutDashboard, ArrowUp, ArrowDown, Menu as MenuIcon } from 'lucide-react'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/utils'
import { Modal, PageHead, Toggle, ConfirmDialog, EmptyState, Field, TH, TD, TableWrap } from './ui'
import type { Banner, NavLinkT, Motto } from '../../lib/types'

type Tab = 'banners' | 'sections' | 'nav' | 'mottos'

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'banners', label: 'Banners', icon: Megaphone },
  { id: 'sections', label: 'Homepage sections', icon: LayoutDashboard },
  { id: 'nav', label: 'Navigation', icon: Navigation },
  { id: 'mottos', label: 'Mottos', icon: Quote },
]

export default function AdminBanners() {
  const {
    banners, saveBanner, deleteBanner, toast, addLog,
    homeSections, saveHomeSection, moveHomeSection,
    navLinks, saveNavLink, deleteNavLink, moveNavLink,
    mottos, saveMotto, deleteMotto,
  } = useStore()
  const [tab, setTab] = useState<Tab>('banners')
  const [editing, setEditing] = useState<Banner | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [confirming, setConfirming] = useState<Banner | null>(null)
  const [editingNav, setEditingNav] = useState<NavLinkT | null>(null)
  const [isNewNav, setIsNewNav] = useState(false)
  const [confirmingNav, setConfirmingNav] = useState<NavLinkT | null>(null)
  const [editingMotto, setEditingMotto] = useState<Motto | null>(null)
  const [isNewMotto, setIsNewMotto] = useState(false)
  const [confirmingMotto, setConfirmingMotto] = useState<Motto | null>(null)

  const blank = (slot: Banner['slot']): Banner => ({ id: uid('b-'), slot, title: '', subtitle: '', active: true })

  const save = async () => {
    if (!editing!.title.trim()) { toast('Title is required', 'warn'); return }
    const before = banners.find((b) => b.id === editing!.id)
    /* Phase 4 — banners persist through the controller */
    const res = await saveBanner(editing!)
    if (!res.ok) {
      toast(res.error ?? 'The store rejected this banner', 'warn')
      return
    }
    addLog('banner.save', `${editing!.slot}: ${editing!.title.slice(0, 40)}`, { target: `${editing!.slot} · ${editing!.title.slice(0, 40)}`, severity: before ? 'info' : 'success' })
    setEditing(null)
    toast(res.persisted ? (isNew ? 'Banner created' : 'Banner updated — live on storefront') : 'Saved in this browser — store API unreachable', res.persisted ? 'ok' : 'warn')
  }

  const confirmDelete = async () => {
    if (!confirming) return
    await deleteBanner(confirming.id)
    addLog('banner.delete', `Deleted ${confirming.slot} banner — “${confirming.title.slice(0, 40)}”`, { target: confirming.slot, severity: 'critical' })
    toast('Banner deleted')
    setConfirming(null)
  }

  /* ---------- navigation (Phase 3 dynamic navigation) ---------- */
  const saveNav = () => {
    if (!editingNav!.label.trim() || !editingNav!.to.trim()) { toast('Label and link are required', 'warn'); return }
    const to = editingNav!.to.startsWith('/') ? editingNav!.to : '/' + editingNav!.to
    const beforeNav = navLinks.find((n) => n.id === editingNav!.id)
    saveNavLink({ ...editingNav!, to })
    addLog('nav.save', `${editingNav!.label} → ${to}`, { target: editingNav!.label, severity: beforeNav ? 'info' : 'success' })
    setEditingNav(null)
    toast(isNewNav ? 'Navigation link added' : 'Navigation updated — live on storefront')
  }
  const confirmDeleteNav = () => {
    if (!confirmingNav) return
    deleteNavLink(confirmingNav.id)
    addLog('nav.delete', `Removed nav link ${confirmingNav.label}`, { target: confirmingNav.label, severity: 'critical' })
    toast('Navigation link removed')
    setConfirmingNav(null)
  }

  /* ---------- mottos (Phase 3 rotating motto collection) ---------- */
  const saveM = () => {
    if (!editingMotto!.text.trim()) { toast('Motto text is required', 'warn'); return }
    const beforeM = mottos.find((m) => m.id === editingMotto!.id)
    saveMotto(editingMotto!)
    addLog('motto.save', editingMotto!.text.slice(0, 50), { target: editingMotto!.text.slice(0, 50), severity: beforeM ? 'info' : 'success' })
    setEditingMotto(null)
    toast(isNewMotto ? 'Motto added to the rotation' : 'Motto updated')
  }
  const confirmDeleteMotto = () => {
    if (!confirmingMotto) return
    deleteMotto(confirmingMotto.id)
    addLog('motto.delete', confirmingMotto.text.slice(0, 50), { target: confirmingMotto.text.slice(0, 50), severity: 'critical' })
    toast('Motto removed')
    setConfirmingMotto(null)
  }

  const slots: { id: Banner['slot']; label: string; desc: string }[] = [
    { id: 'announcement', label: 'Announcement ticker', desc: 'Rotating top-bar messages shown on every storefront page.' },
    { id: 'hero', label: 'Homepage hero', desc: 'Headline & subheading of the main campaign hero.' },
    { id: 'promo', label: 'Promo campaign', desc: 'Cricket World Cup campaign banner copy on the homepage.' },
  ]

  return (
    <div className="space-y-6">
      <PageHead title="Banners & Homepage Management" sub="Banners, homepage blocks, navigation and mottos — edits apply instantly to the live storefront." />

      {/* tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`chip flex items-center gap-2 border ${tab === t.id ? 'border-zred bg-zred text-white' : 'border-line text-neutral-400 hover:text-white'}`}>
            <t.icon size={13} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'banners' && slots.map((slot) => {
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
              {items.length === 0 && (
                <div className="card p-0">
                  <EmptyState icon={ImageOff} compact title={`No ${slot.id} content`} desc={`Add a ${slot.label.toLowerCase()} entry — it goes live on the storefront instantly.`}
                    action={<button onClick={() => { setEditing(blank(slot.id)); setIsNew(true) }} className="btn btn-red !py-2">Add now</button>} />
                </div>
              )}
              {items.map((b) => (
                <div key={b.id} className={b.active ? 'card p-5' : 'card p-5 opacity-50'}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <span className="chip bg-zred/15 text-zred">{b.slot}</span>
                      <div className="mt-2 font-cond font-semibold uppercase tracking-wide text-white">{b.title}</div>
                      {b.subtitle && <div className="mt-1 text-sm text-neutral-400">{b.subtitle}</div>}
                    </div>
                    <Toggle checked={b.active} onChange={async (v) => { const r = await saveBanner({ ...b, active: v }); if (!r.ok) toast(r.error ?? 'Update rejected', 'warn') }} />
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button onClick={() => { setEditing({ ...b }); setIsNew(false) }} className="chip bg-white/5 text-neutral-300 hover:bg-white/15"><Pencil size={12} /> Edit</button>
                    <button onClick={() => setConfirming(b)} className="chip bg-white/5 text-neutral-300 hover:bg-zred"><Trash2 size={12} /> Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}

      {tab === 'sections' && (
        <div>
          <p className="text-sm text-neutral-400">Toggle which homepage blocks customers see and in which order they render (Phase 3 homepage management).</p>
          <div className="mt-4">
            <TableWrap>
              <thead>
                <tr className="border-b border-line"><TH>Order</TH><TH>Section</TH><TH>Visible</TH><TH className="text-right">Reorder</TH></tr>
              </thead>
              <tbody>
                {homeSections.map((s, i) => (
                  <tr key={s.id} className={`border-b border-line/50 hover:bg-panel/50 ${s.active ? '' : 'opacity-50'}`}>
                    <TD className="num-font text-neutral-500">{i + 1}</TD>
                    <TD className="font-cond font-semibold uppercase tracking-wide text-white">{s.label}</TD>
                    <TD><Toggle checked={s.active} onChange={(v) => { saveHomeSection({ ...s, active: v }); addLog('home.section', `${s.label} ${v ? 'shown' : 'hidden'}`, { target: s.label, severity: 'info' }) }} /></TD>
                    <TD className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <button onClick={() => moveHomeSection(s.id, -1)} disabled={i === 0} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-white disabled:opacity-30" aria-label="Move up"><ArrowUp size={13} /></button>
                        <button onClick={() => moveHomeSection(s.id, 1)} disabled={i === homeSections.length - 1} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-white disabled:opacity-30" aria-label="Move down"><ArrowDown size={13} /></button>
                      </div>
                    </TD>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          </div>
        </div>
      )}

      {tab === 'nav' && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl flex items-center gap-2"><MenuIcon size={17} className="text-zred" /> DYNAMIC NAVIGATION</h2>
              <p className="mt-0.5 text-sm text-neutral-400">The storefront header and mobile menu render from this list — reorder, retitle, hide or add links.</p>
            </div>
            <button onClick={() => { setEditingNav({ id: uid('nav-'), label: '', to: '/shop/', active: true }); setIsNewNav(true) }} className="btn btn-red !py-2.5"><Plus size={14} /> Add link</button>
          </div>
          <div className="mt-4">
            <TableWrap>
              <thead>
                <tr className="border-b border-line"><TH>Order</TH><TH>Label</TH><TH>Link</TH><TH>Visible</TH><TH className="text-right">Actions</TH></tr>
              </thead>
              <tbody>
                {navLinks.length === 0 && (
                  <tr><TD colSpan={5}><EmptyState icon={Navigation} compact title="No navigation links" desc="Add at least one link so customers can browse." /></TD></tr>
                )}
                {navLinks.map((l, i) => (
                  <tr key={l.id} className={`border-b border-line/50 hover:bg-panel/50 ${l.active ? '' : 'opacity-50'}`}>
                    <TD className="num-font text-neutral-500">{i + 1}</TD>
                    <TD className="font-cond font-semibold uppercase tracking-wide text-white">{l.label}</TD>
                    <TD className="num-font text-xs text-neutral-400">{l.to}</TD>
                    <TD><Toggle checked={l.active} onChange={(v) => { saveNavLink({ ...l, active: v }); addLog('nav.toggle', `${l.label} ${v ? 'shown' : 'hidden'}`, { target: l.label, severity: 'info' }) }} /></TD>
                    <TD className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <button onClick={() => moveNavLink(l.id, -1)} disabled={i === 0} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-white disabled:opacity-30" aria-label="Move up"><ArrowUp size={13} /></button>
                        <button onClick={() => moveNavLink(l.id, 1)} disabled={i === navLinks.length - 1} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-white disabled:opacity-30" aria-label="Move down"><ArrowDown size={13} /></button>
                        <button onClick={() => { setEditingNav({ ...l }); setIsNewNav(false) }} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-white" aria-label="Edit"><Pencil size={13} /></button>
                        <button onClick={() => setConfirmingNav(l)} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-zred" aria-label="Delete"><Trash2 size={13} /></button>
                      </div>
                    </TD>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          </div>
        </div>
      )}

      {tab === 'mottos' && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl flex items-center gap-2"><Quote size={17} className="text-zred" /> ROTATING MOTTO COLLECTION</h2>
              <p className="mt-0.5 text-sm text-neutral-400">Active mottos rotate in the storefront footer band every few seconds.</p>
            </div>
            <button onClick={() => { setEditingMotto({ id: uid('m-'), text: '', active: true }); setIsNewMotto(true) }} className="btn btn-red !py-2.5"><Plus size={14} /> Add motto</button>
          </div>
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            {mottos.length === 0 && (
              <div className="card p-0 lg:col-span-2">
                <EmptyState icon={Quote} compact title="No mottos yet" desc="Add brand taglines to rotate above the newsletter band."
                  action={<button onClick={() => { setEditingMotto({ id: uid('m-'), text: '', active: true }); setIsNewMotto(true) }} className="btn btn-red !py-2">Add motto</button>} />
              </div>
            )}
            {mottos.map((m) => (
              <div key={m.id} className={`card p-5 ${m.active ? '' : 'opacity-50'}`}>
                <div className="flex items-start justify-between gap-4">
                  <p className="min-w-0 font-cond text-sm font-semibold uppercase tracking-wider text-white">“{m.text}”</p>
                  <Toggle checked={m.active} onChange={(v) => { saveMotto({ ...m, active: v }); addLog('motto.toggle', m.text.slice(0, 40), { target: m.text.slice(0, 40), severity: 'info' }) }} />
                </div>
                <div className="mt-4 flex gap-2">
                  <button onClick={() => { setEditingMotto({ ...m }); setIsNewMotto(false) }} className="chip bg-white/5 text-neutral-300 hover:bg-white/15"><Pencil size={12} /> Edit</button>
                  <button onClick={() => setConfirmingMotto(m)} className="chip bg-white/5 text-neutral-300 hover:bg-zred"><Trash2 size={12} /> Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* banner modal */}
      {editing && (
        <Modal open onClose={() => setEditing(null)} title={`${isNew ? 'New' : 'Edit'} ${editing.slot} content`}>
          <div className="grid gap-4">
            <Field label="Slot">
              <select value={editing.slot} onChange={(e) => setEditing({ ...editing, slot: e.target.value as Banner['slot'] })} className="field">
                <option value="announcement">Announcement ticker</option>
                <option value="hero">Homepage hero</option>
                <option value="promo">Promo campaign</option>
              </select>
            </Field>
            <Field label="Title / headline" required>
              <input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="field" />
            </Field>
            {editing.slot !== 'announcement' && (
              <Field label="Subtitle">
                <textarea value={editing.subtitle ?? ''} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} rows={2} className="field resize-none" />
              </Field>
            )}
            {editing.slot === 'promo' && (
              <Field label="Link" hint="internal path, e.g. /shop/cricket">
                <input value={editing.link ?? ''} onChange={(e) => setEditing({ ...editing, link: e.target.value })} className="field" placeholder="/shop/cricket" />
              </Field>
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

      {/* nav modal */}
      {editingNav && (
        <Modal open onClose={() => setEditingNav(null)} title={`${isNewNav ? 'New' : 'Edit'} navigation link`}>
          <div className="grid gap-4">
            <Field label="Label" required>
              <input value={editingNav.label} onChange={(e) => setEditingNav({ ...editingNav, label: e.target.value })} className="field" placeholder="Women's Kits" />
            </Field>
            <Field label="Link" required hint="internal path, e.g. /shop/cricket or /about">
              <input value={editingNav.to} onChange={(e) => setEditingNav({ ...editingNav, to: e.target.value })} className="field" placeholder="/shop/cricket" />
            </Field>
            <Toggle checked={editingNav.active} onChange={(v) => setEditingNav({ ...editingNav, active: v })} label="Visible on storefront" />
            <div className="flex gap-3">
              <button onClick={saveNav} className="btn btn-red">{isNewNav ? 'Add link' : 'Save'}</button>
              <button onClick={() => setEditingNav(null)} className="btn btn-ghost">Cancel</button>
            </div>
          </div>
        </Modal>
      )}

      {/* motto modal */}
      {editingMotto && (
        <Modal open onClose={() => setEditingMotto(null)} title={`${isNewMotto ? 'New' : 'Edit'} motto`}>
          <div className="grid gap-4">
            <Field label="Motto text" required>
              <textarea value={editingMotto.text} onChange={(e) => setEditingMotto({ ...editingMotto, text: e.target.value })} rows={2} className="field resize-none" placeholder="Wear the game — your way." />
            </Field>
            <Toggle checked={editingMotto.active} onChange={(v) => setEditingMotto({ ...editingMotto, active: v })} label="Include in rotation" />
            <div className="flex gap-3">
              <button onClick={saveM} className="btn btn-red">{isNewMotto ? 'Add motto' : 'Save'}</button>
              <button onClick={() => setEditingMotto(null)} className="btn btn-ghost">Cancel</button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={!!confirming}
        onClose={() => setConfirming(null)}
        onConfirm={confirmDelete}
        title="Delete this banner?"
        message={`The ${confirming?.slot ?? ''} content “${confirming?.title ?? ''}” disappears from the storefront immediately. This action cannot be undone.`}
        confirmLabel="Delete banner"
      />
      <ConfirmDialog
        open={!!confirmingNav}
        onClose={() => setConfirmingNav(null)}
        onConfirm={confirmDeleteNav}
        title="Remove this navigation link?"
        message={`“${confirmingNav?.label ?? ''}” disappears from the storefront header and mobile menu immediately.`}
        confirmLabel="Remove link"
      />
      <ConfirmDialog
        open={!!confirmingMotto}
        onClose={() => setConfirmingMotto(null)}
        onConfirm={confirmDeleteMotto}
        title="Delete this motto?"
        message={`“${confirmingMotto?.text ?? ''}” is removed from the footer rotation immediately.`}
        confirmLabel="Delete motto"
      />
    </div>
  )
}
