import { useEffect, useState } from 'react'
import { usePage } from '@inertiajs/react'
import { KeyRound, ShieldCheck, ShieldOff, Database } from 'lucide-react'
import { useStore } from '../../lib/store'
import { cx } from '../../lib/utils'
import { serverStaff, serverSetStaffPassword, type ServerStaff } from '../../lib/api'
import { Modal, TD, TH, TableWrap, Field } from './ui'

/**
 * Live database staff roster for the Super Admin — the server-backed answer
 * to "the Super Admin sets a password for himself and the other admins":
 *
 *  - lists every admin account from the users table (not the demo list),
 *    with whether a password has been claimed (password_set_at);
 *  - issues / resets passwords — with "must change at next sign-in" the
 *    teammate is forced through /admin/setup-password before they can work;
 *  - resetting a password also kills that teammate's live sessions.
 *
 * Renders nothing when the API is unreachable or the viewer is not a Super
 * Admin — the demo tables below keep working offline.
 */
export default function ServerStaffPanel() {
  const { toast, addLog } = useStore()
  const page = usePage() as unknown as { props: { auth?: { user: { adminRole?: string | null; id: number } | null } } }
  const serverUser = page.props.auth?.user
  const isSuperOnServer = serverUser?.adminRole === 'super_admin'

  const [staff, setStaff] = useState<ServerStaff[] | null>(null)
  const [target, setTarget] = useState<ServerStaff | null>(null)
  const [form, setForm] = useState({ password: '', confirm: '', mustChange: true })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!isSuperOnServer) return
    serverStaff().then((rows) => setStaff(rows))
  }, [isSuperOnServer, staff?.length])

  if (!isSuperOnServer || !staff) return null

  const openFor = (s: ServerStaff) => {
    setTarget(s)
    setForm({ password: '', confirm: '', mustChange: true })
    setError('')
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!target) return
    setError('')
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return }
    setBusy(true)
    const r = await serverSetStaffPassword(target.id, form.password, form.mustChange)
    setBusy(false)
    if (r === null) { setError('Server unreachable — try again.'); return }
    if (!r.ok) { setError(r.error); return }
    setStaff((prev) => (prev ? prev.map((s) => (s.id === r.staff.id ? r.staff : s)) : prev))
    addLog('admin.password', `Password ${form.mustChange ? 'issued (change at first sign-in)' : 'set'} for ${r.staff.email} — live sessions revoked`, {
      target: r.staff.email, severity: form.mustChange ? 'info' : 'critical',
    })
    toast(`${r.staff.name} ${form.mustChange ? 'will set a new password at next sign-in' : 'can now sign in with the password you set'}`)
    setTarget(null)
  }

  const unsetCount = staff.filter((s) => !s.passwordSet).length

  return (
    <div className="card border-zred/30 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center border border-zred/40 bg-zred/10 text-zred"><Database size={18} /></span>
          <div>
            <h2 className="font-display text-lg">Database accounts — real passwords</h2>
            <p className="text-xs text-neutral-400">
              These are the actual admin rows in the store database (server sessions). Set a password for each teammate;
              with “must change at next sign-in” they pick their own before the console opens.
            </p>
          </div>
        </div>
        <span className={cx('chip border !text-[11px]', unsetCount > 0 ? 'border-amber-500/50 bg-amber-500/10 text-amber-400' : 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400')}>
          <KeyRound size={12} /> {unsetCount === 0 ? 'all passwords claimed' : `${unsetCount} awaiting password setup`}
        </span>
      </div>

      <div className="mt-4">
      <TableWrap>
        <thead>
          <tr className="border-b border-line">
            <TH>Account</TH><TH>Role</TH><TH>Status</TH><TH>Password</TH><TH />
          </tr>
        </thead>
        <tbody>
          {staff.map((s) => (
            <tr key={s.id} className={cx('border-b border-line/50 hover:bg-panel/50', s.adminStatus === 'suspended' && 'opacity-55')}>
              <TD>
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center bg-charcoal font-display text-sm text-zred">{s.name.slice(0, 2).toUpperCase()}</span>
                  <div>
                    <div className="font-medium text-white">
                      {s.name}
                      {serverUser?.id === s.id && <span className="ml-2 text-[10px] font-cond uppercase tracking-widest text-neutral-500">(you)</span>}
                    </div>
                    <div className="text-xs text-neutral-500">{s.email}</div>
                  </div>
                </div>
              </TD>
              <TD><span className="text-sm text-neutral-300">{(s.adminRole ?? '—').replace(/_/g, ' ')}</span></TD>
              <TD>
                {s.adminStatus === 'suspended'
                  ? <span className="inline-flex items-center gap-1.5 text-xs text-red-400"><ShieldOff size={13} /> suspended</span>
                  : <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400"><ShieldCheck size={13} /> active</span>}
              </TD>
              <TD>
                {s.passwordSet
                  ? <span className="text-xs text-neutral-400">claimed</span>
                  : <span className="chip border border-amber-500/50 bg-amber-500/10 text-amber-400 !text-[10px]">not set — locked out</span>}
              </TD>
              <TD>
                {serverUser?.id !== s.id && s.adminStatus !== 'suspended' && (
                  <button onClick={() => openFor(s)} className="btn btn-dark !py-1.5 !text-xs"><KeyRound size={12} /> {s.passwordSet ? 'Reset password' : 'Set password'}</button>
                )}
              </TD>
            </tr>
          ))}
        </tbody>
      </TableWrap>
      </div>

      <Modal open={target !== null} onClose={() => setTarget(null)} title={`Password for ${target?.name ?? ''}`}>
        <form onSubmit={submit} className="space-y-4">
          <Field label="New password" required hint="minimum 10 characters with letters and numbers — share it privately">
            <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} type="password" minLength={10} placeholder="Temporary password" className="field" required />
          </Field>
          <Field label="Confirm password" required>
            <input value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} type="password" placeholder="Repeat the password" className="field" required />
          </Field>
          <label className="flex cursor-pointer items-start gap-3 text-sm text-neutral-300">
            <input checked={form.mustChange} onChange={(e) => setForm({ ...form, mustChange: e.target.checked })} type="checkbox" className="mt-1 accent-zred" />
            <span>
              <b className="text-white">Must change at next sign-in</b> — the teammate signs in with this temporary password,
              then is forced to set their own before the console opens.
            </span>
          </label>
          {error && <p className="border border-zred/40 bg-zred/10 p-3 text-sm text-zred">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTarget(null)} className="btn btn-ghost !py-2.5">Cancel</button>
            <button disabled={busy} className="btn btn-red !py-2.5 disabled:opacity-50">{busy ? 'Saving…' : 'Save password'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
