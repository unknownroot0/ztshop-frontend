import { ScrollText, Trash2, ShieldCheck, KeyRound, Globe } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useStore } from '../../lib/store'
import { formatDateTime, cx } from '../../lib/utils'
import { PageHead, TH, TD, TableWrap, ConfirmDialog, EmptyState, EmptyRow } from './ui'

const ACTION_COLORS: Record<string, string> = {
  'settings.update': 'bg-amber-500/15 text-amber-400',
  'product.update': 'bg-blue-500/15 text-blue-400',
  'product.create': 'bg-emerald-500/15 text-emerald-400',
  'product.delete': 'bg-zred/15 text-zred',
  'coupon.create': 'bg-purple-500/15 text-purple-400',
  'coupon.save': 'bg-purple-500/15 text-purple-400',
  'order.status': 'bg-cyan-500/15 text-cyan-400',
  'banner.save': 'bg-pink-500/15 text-pink-400',
  'shipping.update': 'bg-teal-500/15 text-teal-400',
  'payments.update': 'bg-indigo-500/15 text-indigo-400',
  'store.update': 'bg-amber-500/15 text-amber-400',
  'catalog.reset': 'bg-zred/15 text-zred',
  'user.permissions': 'bg-white/10 text-neutral-300',
  'permissions.update': 'bg-indigo-500/15 text-indigo-400',
  'permissions.reset': 'bg-zred/15 text-zred',
  'role.save': 'bg-indigo-500/15 text-indigo-400',
  'role.delete': 'bg-zred/15 text-zred',
  'backup.run': 'bg-teal-500/15 text-teal-400',
  'order.create': 'bg-emerald-500/15 text-emerald-400',
  'order.edit': 'bg-blue-500/15 text-blue-400',
  'nav.save': 'bg-pink-500/15 text-pink-400',
  'motto.save': 'bg-pink-500/15 text-pink-400',
  'home.section': 'bg-pink-500/15 text-pink-400',
  'limits.update': 'bg-amber-500/15 text-amber-400',
}

type Tab = 'activity' | 'logins'

export default function AdminLogs() {
  const { logs, clearLogs, toast, loginHistory, clearLoginHistory } = useStore()
  const [tab, setTab] = useState<Tab>('activity')
  const [q, setQ] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [confirmingLogins, setConfirmingLogins] = useState(false)

  const filteredLogs = useMemo(() => {
    const s = q.toLowerCase()
    if (!s) return logs
    return logs.filter((l) => (l.user + ' ' + l.action + ' ' + l.detail + ' ' + (l.ip ?? '')).toLowerCase().includes(s))
  }, [logs, q])

  const filteredLogins = useMemo(() => {
    const s = q.toLowerCase()
    if (!s) return loginHistory
    return loginHistory.filter((l) => (l.email + ' ' + l.ip + ' ' + l.method).toLowerCase().includes(s))
  }, [loginHistory, q])

  const failedLogins = loginHistory.filter((l) => !l.ok).length

  return (
    <div className="space-y-6">
      <PageHead
        title="Activity & Security Logs"
        sub={`${logs.length} activity entries · ${loginHistory.length} login events with IP tracking`}
        action={
          <div className="flex gap-2">
            {tab === 'activity' && (
              <button onClick={() => setConfirming(true)} disabled={logs.length === 0} className="btn btn-dark !py-2.5">
                <Trash2 size={14} /> Clear log
              </button>
            )}
            {tab === 'logins' && (
              <button onClick={() => setConfirmingLogins(true)} disabled={loginHistory.length === 0} className="btn btn-dark !py-2.5">
                <Trash2 size={14} /> Clear history
              </button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-2">
          <button onClick={() => setTab('activity')} className={cx('chip flex items-center gap-2 border', tab === 'activity' ? 'border-zred bg-zred text-white' : 'border-line text-neutral-400 hover:text-white')}>
            <ScrollText size={13} /> Activity log
          </button>
          <button onClick={() => setTab('logins')} className={cx('chip flex items-center gap-2 border', tab === 'logins' ? 'border-zred bg-zred text-white' : 'border-line text-neutral-400 hover:text-white')}>
            <KeyRound size={13} /> Login history
          </button>
        </div>
        <div className="relative ml-auto w-72">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by user, action, IP…" className="field !pl-4 text-sm" />
        </div>
      </div>

      <div className="card flex items-center gap-3 p-4 text-sm text-neutral-400">
        <ShieldCheck size={16} className="text-zred" />
        {tab === 'activity'
          ? 'Logs persist in browser localStorage with the simulated source IP of every action — clearing site data resets the demo.'
          : `Every sign-in attempt (admin console and storefront) is recorded with a simulated IP. ${failedLogins} failed attempt${failedLogins === 1 ? '' : 's'} on record.`}
      </div>

      {tab === 'activity' && (
        <TableWrap>
          <thead>
            <tr className="border-b border-line"><TH>Time</TH><TH>User</TH><TH>IP</TH><TH>Action</TH><TH>Detail</TH></tr>
          </thead>
          <tbody>
            {filteredLogs.map((l) => (
              <tr key={l.id} className="border-b border-line/50 hover:bg-panel/50">
                <TD className="whitespace-nowrap text-xs text-neutral-500">{formatDateTime(l.ts)}</TD>
                <TD className="text-xs">{l.user}</TD>
                <TD><span className="inline-flex items-center gap-1.5 num-font text-xs text-neutral-400"><Globe size={11} /> {l.ip ?? '—'}</span></TD>
                <TD><span className={cx('chip', ACTION_COLORS[l.action] ?? 'bg-white/10 text-neutral-300')}>{l.action}</span></TD>
                <TD className="text-neutral-300">{l.detail}</TD>
              </tr>
            ))}
            {filteredLogs.length === 0 && (
              <EmptyRow colSpan={5}>
                <EmptyState icon={ScrollText} compact title="No matching activity" desc={q ? 'Adjust the filter to see more entries.' : 'Make a change in any admin module and it will appear here.'} />
              </EmptyRow>
            )}
          </tbody>
        </TableWrap>
      )}

      {tab === 'logins' && (
        <TableWrap>
          <thead>
            <tr className="border-b border-line"><TH>Time</TH><TH>Account</TH><TH>IP address</TH><TH>Method</TH><TH>Result</TH></tr>
          </thead>
          <tbody>
            {filteredLogins.map((l) => (
              <tr key={l.id} className="border-b border-line/50 hover:bg-panel/50">
                <TD className="whitespace-nowrap text-xs text-neutral-500">{formatDateTime(l.ts)}</TD>
                <TD className="text-xs">{l.email}</TD>
                <TD><span className="inline-flex items-center gap-1.5 num-font text-xs text-neutral-400"><Globe size={11} /> {l.ip}</span></TD>
                <TD><span className="chip bg-white/5 text-neutral-300">{l.method === 'admin' ? 'Admin console' : 'Storefront'}</span></TD>
                <TD>
                  <span className={cx('chip', l.ok ? 'bg-emerald-500/15 text-emerald-400' : 'bg-zred/15 text-zred')}>
                    {l.ok ? 'Success' : 'Failed'}
                  </span>
                </TD>
              </tr>
            ))}
            {filteredLogins.length === 0 && (
              <EmptyRow colSpan={5}>
                <EmptyState icon={KeyRound} compact title="No login events" desc={q ? 'Adjust the filter to see more events.' : 'Sign in attempts appear here with their source IP.'} />
              </EmptyRow>
            )}
          </tbody>
        </TableWrap>
      )}

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => { clearLogs(); toast('Activity log cleared'); setConfirming(false) }}
        title="Clear the activity log?"
        message={`All ${logs.length} entries will be removed from this browser. New actions will start recording again immediately.`}
        confirmLabel="Clear log"
      />
      <ConfirmDialog
        open={confirmingLogins}
        onClose={() => setConfirmingLogins(false)}
        onConfirm={() => { clearLoginHistory(); toast('Login history cleared'); setConfirmingLogins(false) }}
        title="Clear the login history?"
        message={`All ${loginHistory.length} login events will be removed from this browser. Future sign-ins record again immediately.`}
        confirmLabel="Clear history"
      />
    </div>
  )
}
