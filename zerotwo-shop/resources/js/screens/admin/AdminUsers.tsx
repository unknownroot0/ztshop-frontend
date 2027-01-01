import { useState } from 'react'
import { Plus, ShieldCheck, UserCog, ShieldAlert, ShieldOff, Trash2, Lock, Check, Minus, Users, Pencil, RotateCcw } from 'lucide-react'
import { useStore } from '../../lib/store'
import { formatDate, cx, uid } from '../../lib/utils'
import { ADMIN_ROLES, SECTION_LABELS } from '../../lib/data'
import type { AdminRole, AdminSection, User, CustomRole } from '../../lib/types'
import { Modal, PageHead, TH, TD, TableWrap, StatCard, ConfirmDialog, Field } from './ui'
import ServerStaffPanel from './ServerStaffPanel'

const SECTION_ORDER: AdminSection[] = [
  'overview', 'products', 'categories', 'variations', 'inventory', 'limits', 'orders', 'customers',
  'coupons', 'banners', 'reviews', 'newsletter', 'shipping', 'payments', 'settings', 'users', 'logs',
]

const SHORT: Record<AdminSection, string> = {
  overview: 'OVW', products: 'PRD', categories: 'CAT', variations: 'PRC', inventory: 'INV', limits: 'LMT',
  orders: 'ORD', customers: 'CUS', coupons: 'CPN', banners: 'BAN', reviews: 'REV',
  newsletter: 'NWS', shipping: 'SHP', payments: 'PAY', settings: 'SET', users: 'USR', logs: 'LOG',
}

const BUILTIN_ROLES: { id: AdminRole; label: string; short: string; desc: string }[] = ADMIN_ROLES

export default function AdminUsers() {
  const {
    users, session, adminRole, toast, addLog, addUser, updateUser, deleteUser,
    permissions, updateRolePermissions, resetPermissions,
    customRoles, saveCustomRole, deleteCustomRole, roleLabelOf,
  } = useStore()
  const admins = users.filter((u) => u.role === 'admin')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', role: 'support_agent' as string, password: '' })
  const [formErrors, setFormErrors] = useState<{ name?: string; email?: string; password?: string }>({})
  const [confirming, setConfirming] = useState<User | null>(null)
  const [editingRole, setEditingRole] = useState<CustomRole | null>(null)
  const [isNewRole, setIsNewRole] = useState(false)
  const [confirmingRole, setConfirmingRole] = useState<CustomRole | null>(null)
  const [confirmingReset, setConfirmingReset] = useState(false)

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
    if (form.password.length < 8) errs.password = 'Set a temporary password of at least 8 characters.'
    setFormErrors(errs)
    if (Object.keys(errs).length > 0) return
    const u: User = {
      id: uid('u-'),
      name: form.name.trim(),
      email,
      phone: '',
      password: form.password,
      role: 'admin',
      adminRole: form.role,
      adminStatus: 'active',
      addresses: [],
      createdAt: new Date().toISOString(),
    }
    addUser(u)
    addLog('admin.invite', `Invited ${email} as ${roleLabelOf(form.role)}`, {
      target: email,
      severity: 'success',
      meta: { role: roleLabelOf(form.role), sections: permissions[form.role as AdminRole]?.length ?? 0 },
    })
    toast(`${u.name} added as ${roleLabelOf(form.role)} — share the temporary password with them privately`)
    setForm({ name: '', email: '', role: 'support_agent', password: '' })
    setFormErrors({})
    setAdding(false)
  }

  const changeRole = (a: User, role: string) => {
    if (!guard(a)) return
    if ((a.adminRole ?? 'super_admin') === 'super_admin' && role !== 'super_admin' && superAdmins.length <= 1) {
      toast('Store must keep at least one Super Admin', 'warn'); return
    }
    updateUser(a.id, { adminRole: role })
    addLog('admin.role_change', `${a.email} role → ${roleLabelOf(role)}`, {
      target: a.email,
      severity: 'warning',
      changes: [{ field: 'Role', from: roleLabelOf(a.adminRole ?? 'super_admin'), to: roleLabelOf(role) }],
    })
    toast(`${a.email} is now ${roleLabelOf(role)}`)
  }

  const toggleStatus = (a: User) => {
    if (!guard(a)) return
    if ((a.adminRole ?? 'super_admin') === 'super_admin' && a.adminStatus !== 'suspended' && superAdmins.length <= 1) {
      toast('Cannot suspend the last active Super Admin', 'warn'); return
    }
    const next = a.adminStatus === 'suspended' ? 'active' : 'suspended'
    updateUser(a.id, { adminStatus: next })
    addLog(next === 'suspended' ? 'admin.suspend' : 'admin.reactivate', `${a.email} ${next}`, {
      target: a.email,
      severity: next === 'suspended' ? 'critical' : 'success',
      changes: [{ field: 'Account status', from: next === 'suspended' ? 'active' : 'suspended', to: next }],
    })
    toast(next === 'suspended' ? `${a.name} suspended` : `${a.name} reactivated`)
  }

  const removeAdmin = (a: User) => {
    deleteUser(a.id)
    addLog('admin.remove', `Removed admin ${a.email} — members reassigned, access revoked`, { target: a.email, severity: 'critical' })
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

  /* ---------- Phase 4 granular permissions ---------- */
  const togglePerm = (role: AdminRole, section: AdminSection) => {
    if (!isSuper) { toast('Only a Super Admin can edit permissions', 'warn'); return }
    if (role === 'super_admin') { toast('Super Admin always has full access', 'warn'); return }
    const current = permissions[role] ?? []
    const next = current.includes(section) ? current.filter((s) => s !== section) : [...current, section]
    updateRolePermissions(role, next)
    addLog('permissions.update', `${roleLabelOf(role)} ${current.includes(section) ? 'lost' : 'gained'} access to ${SECTION_LABELS[section]}`, {
      target: roleLabelOf(role),
      severity: 'warning',
      changes: [{ field: SECTION_LABELS[section], from: current.includes(section) ? 'Allowed' : 'Locked', to: current.includes(section) ? 'Locked' : 'Allowed' }],
    })
  }

  const sectionsOf = (roleId: string): AdminSection[] => {
    const custom = customRoles.find((r) => r.id === roleId)
    if (custom) return custom.permissions
    return permissions[roleId as AdminRole] ?? []
  }

  const saveRole = () => {
    if (!editingRole!.label.trim()) { toast('Role name is required', 'warn'); return }
    saveCustomRole(editingRole!)
    addLog('role.save', `Custom role “${editingRole!.label}” with ${editingRole!.permissions.length} sections`, {
      target: editingRole!.label,
      severity: isNewRole ? 'success' : 'info',
      meta: { sections: editingRole!.permissions.length },
    })
    toast(isNewRole ? `Custom role “${editingRole!.label}” created` : 'Custom role updated')
    setEditingRole(null)
  }

  const confirmDeleteRole = () => {
    if (!confirmingRole) return
    deleteCustomRole(confirmingRole.id)
    addLog('role.delete', `Custom role “${confirmingRole.label}” removed — members reassigned to Viewer`, { target: confirmingRole.label, severity: 'critical' })
    toast(`Role “${confirmingRole.label}” removed`)
    setConfirmingRole(null)
  }

  const roleRows: { id: string; label: string; short: string; desc: string; isCustom: boolean }[] = [
    ...BUILTIN_ROLES.map((r) => ({ id: r.id as string, label: r.label, short: r.short, desc: r.desc, isCustom: false })),
    ...customRoles.map((r) => ({ id: r.id, label: `${r.label}`, short: 'CR', desc: r.desc || 'Admin-defined custom role.', isCustom: true })),
  ]

  return (
    <div className="space-y-6">
      <PageHead
        title="Admin Users & Roles"
        sub="Team accounts, role assignment, granular permissions and custom roles."
        action={
          <div className="flex gap-2">
            {isSuper && <button onClick={() => { setEditingRole({ id: uid('role-'), label: '', desc: '', permissions: ['overview'] }); setIsNewRole(true) }} className="btn btn-dark !py-2.5"><Plus size={14} /> New role</button>}
            {canManage && <button onClick={() => setAdding(true)} className="btn btn-red !py-2.5"><Plus size={15} /> Invite admin</button>}
          </div>
        }
      />

      {/* Hosting mode — the real database roster with password issuing (Super Admin only). */}
      <ServerStaffPanel />

      {!isSuper && (
        <div className="card flex items-start gap-3 border-amber-500/30 p-4">
          <ShieldAlert size={17} className="mt-0.5 shrink-0 text-amber-400" />
          <p className="text-sm text-neutral-400">
            You are viewing as <b className="text-white">{roleLabelOf(adminRole)}</b> — role management is restricted to Super Admin. Switch the role in the top bar to edit.
          </p>
        </div>
      )}

      {/* stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Users} value={admins.length} label="Team members" />
        <StatCard icon={ShieldCheck} value={activeCount} label="Active accounts" />
        <StatCard icon={ShieldOff} value={suspendedCount} label="Suspended" />
        <StatCard icon={UserCog} value={BUILTIN_ROLES.length + customRoles.length} label="Roles configured" />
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
            const perms = sectionsOf(role)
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
                      onChange={(e) => changeRole(a, e.target.value)}
                      className="field !w-44 !py-1.5 text-xs"
                    >
                      {BUILTIN_ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                      {customRoles.length > 0 && <optgroup label="Custom roles">
                        {customRoles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                      </optgroup>}
                    </select>
                  ) : (
                    <span className="chip bg-zred/15 text-zred">{roleLabelOf(role)}</span>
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

      {/* editable permission matrix (Phase 4 granular permissions) */}
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl">Roles &amp; Permissions Matrix</h2>
            <p className="mt-1 text-xs text-neutral-500">
              {isSuper ? 'Click a cell to grant or revoke section access — the sidebar and pages adapt instantly.' : 'What each role can open in the console. Only Super Admin can edit.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isSuper && <button onClick={() => setConfirmingReset(true)} className="btn btn-dark !py-2 text-xs"><RotateCcw size={12} /> Reset to defaults</button>}
            <span className="chip bg-white/5 text-neutral-400"><Lock size={12} /> Enforced in this demo</span>
          </div>
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line">
                <TH>Role</TH>
                {SECTION_ORDER.map((s) => <TH key={s} className="text-center">{SHORT[s]}</TH>)}
              </tr>
            </thead>
            <tbody>
              {roleRows.map((r) => {
                const isSuperRow = r.id === 'super_admin'
                const current = isSuperRow ? SECTION_ORDER : sectionsOf(r.id)
                return (
                  <tr key={r.id} className={cx('border-b border-line/50', r.id === adminRole && 'bg-zred/5')}>
                    <TD>
                      <div className="flex items-center gap-2">
                        <span className={cx('grid h-7 w-7 shrink-0 place-items-center font-display text-[10px]', r.id === adminRole ? 'bg-zred text-white' : 'bg-panel2 text-neutral-400')}>{r.short}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-cond text-xs font-semibold uppercase tracking-wider text-white">{r.label}</span>
                            {r.isCustom && <span className="chip bg-white/10 text-[9px] text-neutral-400">custom</span>}
                          </div>
                          <div className="max-w-56 text-[11px] text-neutral-500">{r.desc}</div>
                        </div>
                        {isSuper && r.isCustom && (
                          <span className="flex flex-col gap-1">
                            <button onClick={() => { setEditingRole({ ...customRoles.find((x) => x.id === r.id)! }); setIsNewRole(false) }} className="grid h-6 w-6 place-items-center border border-line text-neutral-400 hover:text-white" aria-label="Edit role"><Pencil size={11} /></button>
                            <button onClick={() => setConfirmingRole(customRoles.find((x) => x.id === r.id)!)} className="grid h-6 w-6 place-items-center border border-line text-neutral-400 hover:text-zred" aria-label="Delete role"><Trash2 size={11} /></button>
                          </span>
                        )}
                      </div>
                    </TD>
                    {SECTION_ORDER.map((s) => (
                      <TD key={s} className="text-center">
                        {isSuperRow ? (
                          <span className="mx-auto" title="Super Admin always has access"><Check size={15} className="text-emerald-400" /></span>
                        ) : (
                          <button
                            onClick={() => !r.isCustom && togglePerm(r.id as AdminRole, s)}
                            className="mx-auto grid h-7 w-7 place-items-center transition-colors hover:bg-white/5"
                            aria-label={`${current.includes(s) ? 'Revoke' : 'Grant'} ${SECTION_LABELS[s]} for ${r.label}`}
                            title={r.isCustom ? 'Edit this custom role’s permissions with the pencil button' : `${current.includes(s) ? 'Revoke' : 'Grant'} ${SECTION_LABELS[s]}`}
                          >
                            {current.includes(s)
                              ? <Check size={15} className="text-emerald-400" />
                              : <Minus size={15} className="text-neutral-700" />}
                          </button>
                        )}
                      </TD>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[10px] text-neutral-500">
          {SECTION_ORDER.map((s) => <span key={s}><b className="text-neutral-300">{SHORT[s]}</b> {SECTION_LABELS[s]}</span>)}
        </div>
        <p className="mt-3 border border-dashed border-zred/40 bg-zred/5 p-3 text-xs text-neutral-400">
          <b className="text-neutral-200">Cart &amp; purchase limits (LMT):</b> a role with this section enabled may open and edit every §25 configuration — global cart limits, per-product quantity rules, customer-group caps and individual overrides. Revoke it to make the limits page read-protected.
        </p>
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
            <Field label="Temporary password" required error={formErrors.password} hint="share it with the new admin privately — they change it after first sign-in">
              <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimum 8 characters" className="field" type="password" minLength={8} />
            </Field>
            <Field label="Assign role">
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="field">
                {BUILTIN_ROLES.map((r) => <option key={r.id} value={r.id}>{r.label} — {r.desc}</option>)}
                {customRoles.map((r) => <option key={r.id} value={r.id}>{r.label} (custom) — {r.permissions.length} sections</option>)}
              </select>
            </Field>
            <div className="flex gap-3">
              <button onClick={addAdmin} className="btn btn-red"><UserCog size={15} /> Create admin</button>
              <button onClick={() => { setAdding(false); setFormErrors({}) }} className="btn btn-ghost">Cancel</button>
            </div>
          </div>
        </Modal>
      )}

      {editingRole && (
        <Modal open onClose={() => setEditingRole(null)} title={`${isNewRole ? 'New' : 'Edit'} custom role`}>
          <div className="grid gap-4">
            <Field label="Role name" required>
              <input value={editingRole.label} onChange={(e) => setEditingRole({ ...editingRole, label: e.target.value })} className="field" placeholder="Marketing Analyst" />
            </Field>
            <Field label="Description">
              <input value={editingRole.desc} onChange={(e) => setEditingRole({ ...editingRole, desc: e.target.value })} className="field" placeholder="Reads dashboards, reviews and newsletter lists." />
            </Field>
            <div>
              <span className="mb-2 block text-xs text-neutral-500">Allowed sections</span>
              <div className="grid grid-cols-2 gap-2">
                {SECTION_ORDER.map((s) => {
                  const on = editingRole.permissions.includes(s)
                  return (
                    <button key={s} type="button"
                      onClick={() => setEditingRole({
                        ...editingRole,
                        permissions: on ? editingRole.permissions.filter((x) => x !== s) : [...editingRole.permissions, s],
                      })}
                      className={cx('flex items-center gap-2 border px-3 py-2 text-left text-xs transition-colors', on ? 'border-zred bg-zred/10 text-white' : 'border-line text-neutral-400 hover:text-white')}
                      aria-pressed={on}
                    >
                      <span className={cx('grid h-4 w-4 place-items-center border', on ? 'border-zred bg-zred text-white' : 'border-line')}>{on && <Check size={11} />}</span>
                      {SECTION_LABELS[s]}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={saveRole} className="btn btn-red">{isNewRole ? 'Create role' : 'Save role'}</button>
              <button onClick={() => setEditingRole(null)} className="btn btn-ghost">Cancel</button>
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
      <ConfirmDialog
        open={!!confirmingRole}
        onClose={() => setConfirmingRole(null)}
        onConfirm={confirmDeleteRole}
        title="Delete this custom role?"
        message={`“${confirmingRole?.label ?? ''}” disappears from the role list. Members holding it are reassigned to Viewer (read-only) so nobody is locked out.`}
        confirmLabel="Delete role"
      />
      <ConfirmDialog
        open={confirmingReset}
        onClose={() => setConfirmingReset(false)}
        onConfirm={() => { resetPermissions(); addLog('permissions.reset', 'Permission matrix restored to Phase-4 defaults — custom grants discarded', { target: 'Permission matrix', severity: 'critical' }); toast('Permission matrix reset to defaults'); setConfirmingReset(false) }}
        title="Reset all permissions?"
        message="Every built-in role returns to its default section set. Custom roles are not affected."
        confirmLabel="Reset permissions"
      />
    </div>
  )
}
