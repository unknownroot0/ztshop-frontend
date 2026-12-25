import { useState } from 'react'
import { Plus, ShieldCheck, UserCog, ShieldAlert, ShieldOff, Trash2, Lock, Check, Minus, Users } from 'lucide-react'
import { useStore } from '../../lib/store'
import { formatDate, cx, uid } from '../../lib/utils'
import { ADMIN_ROLES, ROLE_PERMISSIONS, SECTION_LABELS, roleLabel } from '../../lib/data'
import type { AdminRole, AdminSection, User } from '../../lib/types'
import { Modal, PageHead, TH, TD, TableWrap, StatCard, ConfirmDialog, Field } from './ui'

const SECTION_ORDER: AdminSection[] = [
  'overview', 'products', 'categories', 'variations', 'inventory', 'limits', 'orders', 'customers',
  'coupons', 'banners', 'reviews', 'newsletter', 'shipping', 'payments', 'settings', 'users', 'logs',
]

const SHORT: Record<AdminSection, string> = {
  overview: 'OVW', products: 'PRD', categories: 'CAT', variations: 'PRC', inventory: 'INV', limits: 'LMT',
  orders: 'ORD', customers: 'CUS', coupons: 'CPN', banners: 'BAN', reviews: 'REV',
  newsletter: 'NWS', shipping: 'SHP', payments: 'PAY', settings: 'SET', users: 'USR', logs: 'LOG',
}

export default function AdminUsers() {
  const { users, session, adminRole, toast, addLog, addUser, updateUser, deleteUser } = useStore()
  const admins = users.filter((u) => u.role === 'admin')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', role: 'support_agent' as AdminRole })
  const [formErrors, setFormErrors] = useState<{ name?: string; email?: string }>({})
  const [confirming, setConfirming] = useState<User | null>(null)

  const isSuper = adminRole === 'super_admin'
  const activeCount = admins.filter((a) => a.adminStatus !== 'suspended').length
  const suspendedCount = admins.length - activeCount
  const superAdmins = admins.filter((a) => (a.adminRole ?? 'super_admin') === 'super_admin' && a.adminStatus !== 'suspended')

  const canManage = isSuper

  const guard = (a: User) => {
    if (!canManage) { toast('Only a Super Admin can manage team accounts', 'warn'); return false }
    if (a.id === session?.id) { toast('You cannot change your own account here', 'warn'); return false }
    return true
  }

  const addAdmin = () => {
    if (!canManage) { toast('Only a Super Admin can invite admins', 'warn'); return }
    const errs: typeof formErrors = {}
    if (!form.name.trim()) errs.name = 'Full name is required.'
    const email = form.email.trim().toLowerCase()
    if (!form.email.trim()) errs.email = 'Email is required.'
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Enter a valid email address.'
    else if (users.some((u) => u.email.toLowerCase() === email)) errs.email = 'This email already has an account.'
    setFormErrors(errs)
    if (Object.keys(errs).length > 0) return
    const u: User = {
      id: uid('u-'),
      name: form.name.trim(),
      email,
      phone: '',
      password: 'admin123',
      role: 'admin',
      adminRole: form.role,
      adminStatus: 'active',
      addresses: [],
      createdAt: new Date().toISOString(),
    }
    addUser(u)
    addLog('admin.invite', `Invited ${email} as ${roleLabel(form.role)}`)
    toast(`${u.name} added as ${roleLabel(form.role)}`)
    setForm({ name: '', email: '', role: 'support_agent' })
    setFormErrors({})
    setAdding(false)
  }

  const changeRole = (a: User, role: AdminRole) => {
    if (!guard(a)) return
    if ((a.adminRole ?? 'super_admin') === 'super_admin' && role !== 'super_admin' && superAdmins.length <= 1) {
      toast('Store must keep at least one Super Admin', 'warn'); return
    }
    updateUser(a.id, { adminRole: role })
    addLog('admin.role_change', `${a.email} role → ${roleLabel(role)}`)
    toast(`${a.email} is now ${roleLabel(role)}`)
  }

  const toggleStatus = (a: User) => {
    if (!guard(a)) return
    if ((a.adminRole ?? 'super_admin') === 'super_admin' && a.adminStatus !== 'suspended' && superAdmins.length <= 1) {
      toast('Cannot suspend the last active Super Admin', 'warn'); return
    }
    const next = a.adminStatus === 'suspended' ? 'active' : 'suspended'
    updateUser(a.id, { adminStatus: next })
    addLog(next === 'suspended' ? 'admin.suspend' : 'admin.reactivate', `${a.email} ${next}`)
    toast(next === 'suspended' ? `${a.name} suspended` : `${a.name} reactivated`)
  }

  // Deletion itself — guards already passed in requestRemove.
  const removeAdmin = (a: User) => {
    deleteUser(a.id)
    addLog('admin.remove', `Removed admin ${a.email}`)
    toast(`${a.name} removed from the team`)
  }

  const requestRemove = (a: User) => {
    if (!canManage) { toast('Only a Super Admin can manage team accounts', 'warn'); return }
    if (a.id === session?.id) { toast('You cannot change your own account here', 'warn'); return }
    if ((a.adminRole ?? 'super_admin') === 'super_admin' && superAdmins.length <= 1) {
      toast('Cannot remove the last Super Admin', 'warn'); return
    }
    setConfirming(a)
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Admin Users & Roles"
        sub="Team accounts, role assignment and the full permission matrix."
        action={canManage && (
          <button onClick={() => setAdding(true)} className="btn btn-red !py-2.5"><Plus size={15} /> Invite admin</button>
        )}
      />

      {!isSuper && (
        <div className="card flex items-start gap-3 border-amber-500/30 p-4">
          <ShieldAlert size={17} className="mt-0.5 shrink-0 text-amber-400" />
          <p className="text-sm text-neutral-400">
            You are viewing as <b className="text-white">{roleLabel(adminRole)}</b> — role management is restricted to Super Admin. Switch the role in the top bar to edit.
          </p>
        </div>
      )}

      {/* stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Users} value={admins.length} label="Team members" />
        <StatCard icon={ShieldCheck} value={activeCount} label="Active accounts" />
        <StatCard icon={ShieldOff} value={suspendedCount} label="Suspended" />
        <StatCard icon={UserCog} value={ADMIN_ROLES.length} label="Roles configured" />
      </div>

      {/* team table */}
      <TableWrap>
        <thead>
          <tr className="border-b border-line">
            <TH>Team member</TH><TH>Role</TH><TH>Status</TH><TH>Sections</TH><TH>Joined</TH><TH />
          </tr>
        </thead>
        <tbody>
          {admins.map((a) => {
            const role = a.adminRole ?? 'super_admin'
            const suspended = a.adminStatus === 'suspended'
            const perms = ROLE_PERMISSIONS[role]
            const self = a.id === session?.id
            return (
              <tr key={a.id} className={cx('border-b border-line/50 hover:bg-panel/50', suspended && 'opacity-55')}>
                <TD>
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center bg-zred font-display text-sm">{a.name.slice(0, 2).toUpperCase()}</span>
                    <div>
                      <div className="font-medium text-white">
                        {a.name}
                        {self && <span className="ml-2 text-[10px] font-cond uppercase tracking-widest text-neutral-500">(you)</span>}
                      </div>
                      <div className="text-xs text-neutral-500">{a.email}</div>
                    </div>
                  </div>
                </TD>
                <TD>
                  {canManage && !self ? (
                    <select
                      value={role}
                      onChange={(e) => changeRole(a, e.target.value as AdminRole)}
                      className="field !w-44 !py-1.5 text-xs"
                    >
                      {ADMIN_ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                    </select>
                  ) : (
                    <span className="chip bg-zred/15 text-zred">{roleLabel(role)}</span>
                  )}
                </TD>
                <TD>
                  {canManage && !self ? (
                    <button
                      onClick={() => toggleStatus(a)}
                      className={cx('chip border transition-colors',
                        suspended ? 'border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20')}
                    >
                      {suspended ? 'Suspended' : 'Active'}
                    </button>
                  ) : (
                    <span className={cx('chip', suspended ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/15 text-emerald-400')}>
                      {suspended ? 'Suspended' : 'Active'}
                    </span>
                  )}
                </TD>
                <TD>
                  <span className="text-xs text-neutral-400">{perms.length} / {SECTION_ORDER.length} sections</span>
                </TD>
                <TD className="text-xs">{formatDate(a.createdAt)}</TD>
                <TD>
                  {canManage && !self && (
                    <button
                      onClick={() => requestRemove(a)}
                      className="grid h-8 w-8 place-items-center border border-line text-neutral-500 transition-colors hover:border-red-500/50 hover:text-red-400"
                      title="Remove admin"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </TD>
              </tr>
            )
          })}
        </tbody>
      </TableWrap>

      {/* permission matrix */}
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl">Roles &amp; Permissions Matrix</h2>
            <p className="mt-1 text-xs text-neutral-500">What each role can open in the console. Sidebar and pages adapt automatically.</p>
          </div>
          <span className="chip bg-white/5 text-neutral-400"><Lock size={12} /> Enforced in this demo</span>
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line">
                <TH>Role</TH>
                {SECTION_ORDER.map((s) => <TH key={s} className="text-center">{SHORT[s]}</TH>)}
              </tr>
            </thead>
            <tbody>
              {ADMIN_ROLES.map((r) => (
                <tr key={r.id} className={cx('border-b border-line/50', r.id === adminRole && 'bg-zred/5')}>
                  <TD>
                    <div className="flex items-center gap-2">
                      <span className={cx('grid h-7 w-7 shrink-0 place-items-center font-display text-[10px]', r.id === adminRole ? 'bg-zred text-white' : 'bg-panel2 text-neutral-400')}>{r.short}</span>
                      <div>
                        <div className="font-cond text-xs font-semibold uppercase tracking-wider text-white">{r.label}</div>
                        <div className="max-w-56 text-[11px] text-neutral-500">{r.desc}</div>
                      </div>
                    </div>
                  </TD>
                  {SECTION_ORDER.map((s) => (
                    <TD key={s} className="text-center">
                      {ROLE_PERMISSIONS[r.id].includes(s) ? (
                        <Check size={15} className="mx-auto text-emerald-400" />
                      ) : (
                        <Minus size={15} className="mx-auto text-neutral-700" />
                      )}
                    </TD>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[10px] text-neutral-500">
          {SECTION_ORDER.map((s) => <span key={s}><b className="text-neutral-300">{SHORT[s]}</b> {SECTION_LABELS[s]}</span>)}
        </div>
      </div>

      <div className="card flex items-start gap-3 p-5">
        <ShieldAlert size={17} className="mt-0.5 shrink-0 text-amber-400" />
        <div className="text-sm text-neutral-400">
          <b className="text-white">Demo note:</b> role switching in the top bar instantly re-filters the console so you can test every role.
          The demo Super Admin is admin@zerotwoshop.com (password admin123) — authentication is not real.
        </div>
      </div>

      {adding && (
        <Modal open onClose={() => { setAdding(false); setFormErrors({}) }} title="Invite Admin User">
          <div className="grid gap-4">
            <Field label="Full name" required error={formErrors.name}>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className="field" />
            </Field>
            <Field label="Email" required error={formErrors.email}>
              <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" className="field" type="email" />
            </Field>
            <Field label="Assign role">
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as AdminRole })} className="field">
                {ADMIN_ROLES.map((r) => <option key={r.id} value={r.id}>{r.label} — {r.desc}</option>)}
              </select>
            </Field>
            <div className="flex items-center gap-2 text-xs text-neutral-500"><ShieldCheck size={13} className="text-zred" /> Demo password is admin123 · stored in this browser only.</div>
            <div className="flex gap-3">
              <button onClick={addAdmin} className="btn btn-red"><UserCog size={15} /> Create admin</button>
              <button onClick={() => { setAdding(false); setFormErrors({}) }} className="btn btn-ghost">Cancel</button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={!!confirming}
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          if (!confirming) return
          removeAdmin(confirming)
          setConfirming(null)
        }}
        title="Remove this admin account?"
        message={`${confirming?.name ?? ''} (${confirming?.email ?? ''}) loses console access immediately. Their customer account is also removed in this demo.`}
        confirmLabel="Remove admin"
      />
    </div>
  )
}
