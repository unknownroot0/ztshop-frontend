import React, { useState } from 'react'
import { useStore } from '../../lib/store'

export default function Profile() {
  const { session, updateProfile, toast } = useStore()
  const [form, setForm] = useState({ name: session!.name, email: session!.email, phone: session!.phone })
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim()) { toast('Name and email are required', 'warn'); return }
    updateProfile(form)
    toast('Profile updated')
  }

  return (
    <div className="card p-6 md:p-8">
      <h2 className="font-display text-xl">PROFILE INFORMATION</h2>
      <p className="mt-1 text-sm text-neutral-400">Update your personal details used for orders.</p>
      <form onSubmit={save} className="mt-6 grid max-w-lg gap-4">
        <div>
          <label className="mb-1.5 block text-xs text-neutral-500">Full name</label>
          <input value={form.name} onChange={(e) => set({ name: e.target.value })} className="field" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-neutral-500">Email</label>
          <input value={form.email} onChange={(e) => set({ email: e.target.value })} type="email" className="field" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-neutral-500">Phone</label>
          <input value={form.phone} onChange={(e) => set({ phone: e.target.value })} className="field" />
        </div>
        <div className="flex items-center gap-3">
          <button className="btn btn-red">Save changes</button>
          <span className="text-xs text-neutral-500">Member since {new Date(session!.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</span>
        </div>
      </form>
    </div>
  )
}
