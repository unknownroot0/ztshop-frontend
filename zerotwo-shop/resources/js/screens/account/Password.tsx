import React, { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { useStore } from '../../lib/store'

export default function Password() {
  const { changePassword, toast } = useStore()
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [error, setError] = useState('')
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (form.next.length < 6) { setError('New password must be at least 6 characters.'); return }
    if (form.next !== form.confirm) { setError('New passwords do not match.'); return }
    const r = changePassword(form.current, form.next)
    if (!r.ok) { setError(r.error ?? 'Could not update'); return }
    setForm({ current: '', next: '', confirm: '' })
    toast('Password updated (demo — stored in this browser only)')
  }

  return (
    <div className="card max-w-lg p-6 md:p-8">
      <h2 className="font-display text-xl">PASSWORD SETTINGS</h2>
      <p className="mt-1 flex items-center gap-2 text-sm text-neutral-400"><KeyRound size={14} className="text-zred" /> Changing your password takes effect immediately.</p>
      <form onSubmit={submit} className="mt-6 grid gap-4">
        <div>
          <label className="mb-1.5 block text-xs text-neutral-500">Current password</label>
          <input value={form.current} onChange={(e) => set({ current: e.target.value })} type="password" className="field" placeholder="Current password" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-neutral-500">New password</label>
          <input value={form.next} onChange={(e) => set({ next: e.target.value })} type="password" className="field" placeholder="Min 6 characters" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-neutral-500">Confirm new password</label>
          <input value={form.confirm} onChange={(e) => set({ confirm: e.target.value })} type="password" className="field" />
        </div>
        {error && <p className="border border-zred/40 bg-zred/10 p-3 text-sm text-zred">{error}</p>}
        <button className="btn btn-red w-fit">Update password</button>
      </form>
    </div>
  )
}
