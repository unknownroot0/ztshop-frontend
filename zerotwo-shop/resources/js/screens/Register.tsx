import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserPlus, ArrowRight, ShieldCheck } from 'lucide-react'
import { useStore } from '../lib/store'

export default function Register() {
  const { register, toast } = useStore()
  const nav = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return }
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return }
    const r = register(form.name, form.email, form.phone, form.password)
    if (!r.ok) { setError(r.error ?? 'Could not register'); return }
    toast('Account created — welcome to ZeroTwo!')
    nav('/account')
  }

  return (
    <div className="grid min-h-[78vh] lg:grid-cols-2">
      <div className="flex items-center justify-center px-4 py-16 max-lg:order-2">
        <div className="w-full max-w-md">
          <span className="section-label">Join the family</span>
          <h1 className="h-display mt-3 text-4xl">Create <span className="text-zred">Account</span></h1>
          <p className="mt-2 text-sm text-neutral-400">Track orders, save wishlists, and get early access to kit drops.</p>

          <form onSubmit={submit} className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs text-neutral-500">Full name</label>
              <input value={form.name} onChange={(e) => set({ name: e.target.value })} className="field" placeholder="Your name" required />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs text-neutral-500">Email</label>
              <input value={form.email} onChange={(e) => set({ email: e.target.value })} type="email" className="field" placeholder="you@example.com" required />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs text-neutral-500">Phone</label>
              <input value={form.phone} onChange={(e) => set({ phone: e.target.value })} className="field" placeholder="+880 1XXX-XXXXXX" required />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-neutral-500">Password</label>
              <input value={form.password} onChange={(e) => set({ password: e.target.value })} type="password" className="field" placeholder="Min 6 characters" required />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-neutral-500">Confirm password</label>
              <input value={form.confirm} onChange={(e) => set({ confirm: e.target.value })} type="password" className="field" placeholder="Repeat password" required />
            </div>
            {error && <p className="border border-zred/40 bg-zred/10 p-3 text-sm text-zred sm:col-span-2">{error}</p>}
            <button className="btn btn-red w-full !py-4 sm:col-span-2"><UserPlus size={16} /> Create account</button>
          </form>

          <p className="mt-6 text-sm text-neutral-400">
            Already a member? <Link to="/login" className="inline-flex items-center gap-1 font-semibold text-zred">Sign in <ArrowRight size={13} /></Link>
          </p>
          <p className="mt-5 flex items-center gap-2 text-[11px] text-neutral-600"><ShieldCheck size={13} /> Demo registration — accounts exist only in this browser's local storage.</p>
        </div>
      </div>

      <div className="relative hidden lg:block">
        <img src="/img/tile-clubs.jpg" alt="ZeroTwo kits" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-tl from-ink via-ink/60 to-transparent" />
        <div className="absolute bottom-16 right-12 max-w-sm text-right">
          <h2 className="h-display text-4xl">18,000+ fans<br /><span className="text-zred">already in</span></h2>
          <p className="mt-3 text-sm text-neutral-300">Early kit drops · member promo codes · free printing alerts.</p>
        </div>
      </div>
    </div>
  )
}
