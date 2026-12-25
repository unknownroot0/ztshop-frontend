import {  useMemo, useState  } from 'react'
import { Search, Trash2, User, Users } from 'lucide-react'
import { useStore } from '../../lib/store'
import { bdt, formatDate } from '../../lib/utils'
import { PageHead, TH, TD, TableWrap, Drawer, EmptyState, EmptyRow } from './ui'
import type { User as U, CustomerGroup } from '../../lib/types'

export default function AdminCustomers() {
  const { users, orders, toast, updateUser } = useStore()
  const [q, setQ] = useState('')
  const [view, setView] = useState<U | null>(null)

  const list = useMemo(() => {
    const s = q.toLowerCase()
    return users.filter((u) => u.role !== 'admin' && (!s || (u.name + u.email + u.phone).toLowerCase().includes(s)))
  }, [users, q])

  const stats = (u: U) => {
    const os = orders.filter((o) => o.userId === u.id && o.status !== 'Cancelled')
    return { count: os.length, spent: os.reduce((s, o) => s + o.total, 0) }
  }

  return (
    <div className="space-y-6">
      <PageHead title="Customer Management" sub={`${list.length} registered customers`} />

      <div className="relative max-w-md">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customers…" className="field !pl-10" />
      </div>

      <TableWrap>
        <thead>
          <tr className="border-b border-line"><TH>Customer</TH><TH>Contact</TH><TH>Segment</TH><TH>Orders</TH><TH>Lifetime spend</TH><TH>Addresses</TH><TH>Joined</TH><TH></TH></tr>
        </thead>
        <tbody>
          {list.map((u) => {
            const st = stats(u)
            return (
              <tr key={u.id} className="border-b border-line/50 hover:bg-panel/50">
                <TD>
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center bg-panel2 font-cond text-sm font-bold text-zred">{u.name.slice(0, 2).toUpperCase()}</span>
                    <span className="font-medium text-white">{u.name}</span>
                  </div>
                </TD>
                <TD>
                  <div className="text-xs">{u.email}</div>
                  <div className="text-xs text-neutral-500">{u.phone || '—'}</div>
                </TD>
                <TD>
                  <select
                    value={u.group ?? 'retail'}
                    onChange={(e) => { updateUser(u.id, { group: e.target.value as CustomerGroup }); toast(`${u.name} → ${e.target.value}`) }}
                    className="field !w-28 !py-1.5 text-xs"
                    aria-label={`Purchase segment for ${u.name}`}
                  >
                    <option value="retail">Retail</option>
                    <option value="wholesale">Wholesale</option>
                    <option value="vip">VIP</option>
                  </select>
                </TD>
                <TD className="num-font">{st.count}</TD>
                <TD className="num-font">{bdt(st.spent)}</TD>
                <TD>{u.addresses.length}</TD>
                <TD className="text-xs">{formatDate(u.createdAt)}</TD>
                <TD className="text-right">
                  <button onClick={() => setView(u)} className="chip bg-white/5 text-neutral-300 hover:bg-zred hover:text-white">View</button>
                </TD>
              </tr>
            )
          })}
          {list.length === 0 && (
            <EmptyRow colSpan={8}>
              <EmptyState icon={Users} compact title="No customers found" desc="Try a different search term. Registered storefront customers appear here." />
            </EmptyRow>
          )}
        </tbody>
      </TableWrap>

      {view && (
        <Drawer open onClose={() => setView(null)} title={`Customer — ${view.name}`}>
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 place-items-center bg-zred font-display text-xl">{view.name.slice(0, 2).toUpperCase()}</span>
            <div>
              <div className="font-cond text-lg font-bold uppercase tracking-wide">{view.name}</div>
              <div className="text-sm text-neutral-400">{view.email} · {view.phone}</div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="chip bg-zred/15 text-zred">{view.group ?? 'retail'} segment</span>
                <span className="text-[11px] text-neutral-500">purchase-limit overrides live in Cart &amp; Purchase Limits</span>
              </div>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            {[
              ['Orders', String(stats(view).count)],
              ['Spend', bdt(stats(view).spent)],
              ['Addresses', String(view.addresses.length)],
            ].map(([l, v]) => (
              <div key={l} className="card p-4"><div className="num-font text-xl text-zred">{v}</div><div className="mt-1 font-cond text-[10px] uppercase tracking-widest text-neutral-500">{l}</div></div>
            ))}
          </div>
          <div className="mt-5">
            <span className="font-cond text-xs font-semibold uppercase tracking-widest text-neutral-500">Saved addresses</span>
            {view.addresses.length === 0 && <p className="mt-2 text-sm text-neutral-500">None saved.</p>}
            {view.addresses.map((a) => (
              <div key={a.id} className="card mt-2 p-4 text-sm text-neutral-300">
                <span className="chip bg-white/5">{a.label}</span>
                <p className="mt-2">{a.line1}, {a.area}, {a.city} {a.postcode}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex justify-between">
            <span className="flex items-center gap-2 text-xs text-neutral-500"><User size={13} /> Joined {formatDate(view.createdAt)}</span>
            <button
              onClick={() => { toast('Demo panel — customer deletion disabled to protect demo data', 'warn'); setView(null) }}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-zred"
            >
              <Trash2 size={13} /> Delete account
            </button>
          </div>
        </Drawer>
      )}
    </div>
  )
}
