import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogIn, ArrowRight, ShieldCheck } from 'lucide-react'
import { useStore } from '../lib/store'

export default function Login() {
  const { login, toast } = useStore()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const r = login(email, password)
    if (!r.ok) { setError(r.error ?? 'Login failed'); return }
    toast('Signed in successfully')
    nav(email.toLowerCase().trim() === 'admin@zerotwoshop.com' ? '/admin' : '/account')
  }

  return (
    <div className="grid min-h-[78vh] lg:grid-cols-2">
      {/* left visual */}
      <div className="relative hidden lg:block">
        <img src="/img/story.jpg" alt="ZeroTwo fans" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-tr from-ink via-ink/60 to-transparent" />
        <div className="absolute bottom-16 left-12 max-w-sm">
          <h2 className="h-display text-4xl">Your kits,<br /><span className="text-zred">your history</span></h2>
          <p className="mt-3 text-sm text-neutral-300">Track orders, manage addresses, review kits and access the admin panel — all in one account.</p>
        </div>
      </div>

      {/* form */}
      <div className="flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md">
          <span className="section-label">Member access</span>
          <h1 className="h-display mt-3 text-4xl">Welcome <span className="text-zred">Back</span></h1>
          <p className="mt-2 text-sm text-neutral-400">Sign in to your ZeroTwo account.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs text-neutral-500">Email</label>
              <input value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} type="email" className="field" placeholder="you@example.com" required />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-neutral-500">Password</label>
              <input value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} type="password" className="field" placeholder="••••••••" required />
            </div>
            {error && <p className="border border-zred/40 bg-zred/10 p-3 text-sm text-zred">{error}</p>}
            <button className="btn btn-red w-full !py-4"><LogIn size={16} /> Sign in</button>
          </form>

          <div className="mt-5 border border-dashed border-zred/40 bg-zred/5 p-4 text-xs text-neutral-400">
            <div className="font-cond font-semibold uppercase tracking-widest text-zred">Demo credentials</div>
            <p className="mt-2">Customer: <button onClick={() => { setEmail('rakib@example.com'); setPassword('demo123') }} className="text-white underline underline-offset-4">rakib@example.com / demo123</button></p>
            <p className="mt-1">Admin: <button onClick={() => { setEmail('admin@zerotwoshop.com'); setPassword('admin123') }} className="text-white underline underline-offset-4">admin@zerotwoshop.com / admin123</button></p>
          </div>

          <p className="mt-6 text-sm text-neutral-400">
            New here? <Link to="/register" className="inline-flex items-center gap-1 font-semibold text-zred hover:gap-2 transition-all">Create an account <ArrowRight size={13} /></Link>
          </p>
          <p className="mt-6 flex items-center gap-2 text-[11px] text-neutral-600"><ShieldCheck size={13} /> Demonstration auth — no real credentials are stored beyond this browser.</p>
        </div>
      </div>
    </div>
  )
}
