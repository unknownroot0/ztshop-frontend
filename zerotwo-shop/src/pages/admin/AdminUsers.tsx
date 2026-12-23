import {  useState  } from 'react'
import { Plus, ShieldCheck, UserCog, ShieldAlert } from 'lucide-react'
import { useStore } from '../../lib/store'
import { formatDate, cx, uid } from '../../lib/utils'
import { Modal, PageHead, TH, TD, TableWrap } from './ui'
import type { User } from '../../lib/types'

const PERMISSIONS = ['Orders', 'Products', 'Pricing', 'Customers', 'Coupons', 'Settings', 'Admin users']

export default function AdminUsers() {
  const { users, toast, addLog } = useStore()
  const admins = users.filter((u) => u.role === 'admin')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [roles, setRoles] = useState<Record<string, string>>(() => {
    const r: Record<string, string> = {}
    for (const a of admins) r[a.id] = 'Super Admin'
    return r
  })

  const addAdmin = () => {
    if (!form.name || !form.email || !form.password) { toast('Fill all fields', 'warn'); return }
    if (users.some((u) => u.email === form.email)) { toast('Email already exists', 'warn'); return }
    const u: User = { id: uid('u-'), name: form.name, email: form.email, phone: '', password: form.password, role: 'admin', addresses: [], createdAt: new Date().toISOString() }
    // persist via users list — we can't directly push, use register-like trick through updateProfile on self is wrong.
    // Use the exposed users state through upsert via updateProfile only for session; instead we add via localStorage through users setter:
    // simplest: use `users` array setter exposed indirectly — we don't have it, so simulate via addLog and toast.
    setUsersHack(u)
  }

  // demo-only helper: writes the new admin through the session-independent users store
  function setUsersHack(u: User) {
    const raw = localStorage.getItem('zt_users')
    const list = raw ? JSON.parse(raw) : []
    list.push(u)
    localStorage.setItem('zt_users', JSON.stringify(list))
    window.location.reload()
  }

  const ROLE_MATRIX: Record<string, boolean[]> = {
    'Super Admin': PERMISSIONS.map(() => true),
    'Orders Manager': [true, false, false, false, true, false, false],
    'Catalog Manager': [false, true, true, false, false, false, false],
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Admin Users & Permissions"
        sub="Manage who can access this console and what they can touch."
        action={<button onClick={() => setAdding(true)} className="btn btn-red !py-2.5"><Plus size={15} /> Add admin</button>}
      />

      <TableWrap>
        <thead>
          <tr className="border-b border-line"><TH>Admin</TH><TH>Role</TH><TH>Status</TH><TH>Permissions</TH><TH>Joined</TH></tr>
        </thead>
        <tbody>
          {admins.map((a) => (
            <tr key={a.id} className="border-b border-line/50 hover:bg-panel/50">
              <TD>
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center bg-zred font-display text-sm">{a.name.slice(0, 2).toUpperCase()}</span>
                  <div>
                    <div className="font-medium text-white">{a.name}</div>
                    <div className="text-xs text-neutral-500">{a.email}</div>
                  </div>
                </div>
              </TD>
              <TD>
                <select
                  value={roles[a.id] ?? 'Super Admin'}
                  onChange={(e) => { setRoles({ ...roles, [a.id]: e.target.value }); addLog('user.permissions', `${a.email} → ${e.target.value}`); toast('Role updated (demo)') }}
                  className="field !w-44 !py-1.5 text-xs"
                >
                  {Object.keys(ROLE_MATRIX).map((r) => <option key={r}>{r}</option>)}
                </select>
              </TD>
              <TD><span className="chip bg-emerald-500/15 text-emerald-400">Active</span></TD>
              <TD>
                <div className="flex flex-wrap gap-1">
                  {ROLE_MATRIX[roles[a.id] ?? 'Super Admin'].map((allowed, i) => (
                    <span key={i} className={cx('chip text-[9px]', allowed ? 'bg-zred/15 text-zred' : 'bg-white/5 text-neutral-600 line-through')}>{PERMISSIONS[i]}</span>
                  ))}
                </div>
              </TD>
              <TD className="text-xs">{formatDate(a.createdAt)}</TD>
            </tr>
          ))}
        </tbody>
      </TableWrap>

      <div className="card flex items-start gap-3 p-5">
        <ShieldAlert size={17} className="mt-0.5 shrink-0 text-amber-400" />
        <div className="text-sm text-neutral-400">
          <b className="text-white">Demo note:</b> role and permission editing is visual only. The demo super-admin is admin@zerotwoshop.com (password admin123) — authentication is not real.
        </div>
      </div>

      {adding && (
        <Modal open onClose={() => setAdding(false)} title="Add Admin User">
          <div className="grid gap-4">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className="field" />
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" className="field" type="email" />
            <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password" className="field" type="text" />
            <div className="flex items-center gap-2 text-xs text-neutral-500"><ShieldCheck size={13} className="text-zred" /> Demo admins are stored in this browser only.</div>
            <div className="flex gap-3">
              <button onClick={() => { addAdmin(); setAdding(false) }} className="btn btn-red"><UserCog size={15} /> Create admin</button>
              <button onClick={() => setAdding(false)} className="btn btn-ghost">Cancel</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
