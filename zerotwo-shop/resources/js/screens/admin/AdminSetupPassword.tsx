import React, { useState } from 'react'
import { Link, DocumentTitle } from '../../lib/router'
import { usePage, router } from '@inertiajs/react'
import { KeyRound } from 'lucide-react'
import { serverSetOwnPassword } from '../../lib/api'
import Toasts from '../../components/Toasts'

/**
 * Forced first-run password setup (password_set_at = NULL).
 *
 * Reachable by a signed-in staff member whose password was never claimed:
 * seeded accounts before the Super Admin issues one, or teammates reset by a
 * Super Admin with "must change at next sign-in". Server middleware
 * ('staff.ready') redirects every other admin page here until the password is
 * set — this screen is the only way out.
 */
export default function AdminSetupPassword() {
  const page = usePage() as unknown as { props: { auth?: { user: { email?: string; name?: string } | null } } }
  const email = page.props.auth?.user?.email ?? ''

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password !== confirm) { setError('Passwords do not match.'); return }
    setBusy(true)
    const r = await serverSetOwnPassword(password)
    setBusy(false)
    if (r === null) { setError('Server unreachable — try again.'); return }
    if (!r.ok) { setError(r.error ?? 'Could not set the password.'); return }
    router.visit('/admin')
  }

  return (
    <div className="grid min-h-screen place-items-center bg-ink px-4">
      <Toasts />
      <DocumentTitle />
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center bg-zred font-display text-xl">Z2</span>
          <span className="leading-none">
            <span className="block font-display text-xl">ZERO TWO</span>
            <span className="block font-cond text-[10px] font-semibold uppercase tracking-[0.42em] text-zred">Admin Console</span>
          </span>
        </Link>
        <form onSubmit={submit} className="card p-7">
          <span className="mx-auto mb-4 grid h-12 w-12 place-items-center border border-zred/40 bg-zred/10 text-zred"><KeyRound size={22} /></span>
          <h1 className="h-display text-center text-2xl">Set Your <span className="text-zred">Password</span></h1>
          <p className="mt-2 text-center text-sm text-neutral-400">
            {email ? (
              <>Signed in as <b className="text-white">{email}</b> — this account has no password of its own yet. Set one to unlock the console.</>
            ) : (
              <>No active admin session — <Link to="/admin/login" className="text-zred hover:underline">sign in first</Link>.</>
            )}
          </p>
          <div className="mt-6 space-y-4">
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="New password (min 10, letters + numbers)" minLength={10} className="field" required />
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} type="password" placeholder="Confirm password" className="field" required />
            {error && <p className="border border-zred/40 bg-zred/10 p-3 text-sm text-zred">{error}</p>}
            <button disabled={busy || !email} className="btn btn-red w-full !py-3.5 disabled:opacity-50">{busy ? 'Saving…' : 'Save password & open console'}</button>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-neutral-600">
            Minimum 10 characters with letters and numbers. If a Super Admin issued you a temporary
            password, replace it with your own — the console stays locked until you do.
          </p>
        </form>
      </div>
    </div>
  )
}
