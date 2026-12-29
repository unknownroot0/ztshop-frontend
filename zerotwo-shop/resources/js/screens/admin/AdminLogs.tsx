import { ScrollText, Trash2, ShieldCheck, KeyRound, Globe, Download, ChevronRight, ChevronDown } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useStore } from '../../lib/store'
import { formatDateTime, relTime, cx } from '../../lib/utils'
import { PageHead, TH, TD, TableWrap, ConfirmDialog, EmptyState, EmptyRow } from './ui'
import type { LogEntry, LogSeverity } from '../../lib/types'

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

/* Activity log 2.0 — severity chip styles (dot keeps the row visually quiet). */
const SEVERITY_STYLES: Record<LogSeverity, string> = {
  info: 'bg-white/10 text-neutral-300',
  success: 'bg-emerald-500/15 text-emerald-400',
  warning: 'bg-amber-500/15 text-amber-400',
  critical: 'bg-zred/15 text-zred',
}
const SEVERITY_DOT: Record<LogSeverity, string> = {
  info: 'bg-neutral-400',
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  critical: 'bg-zred',
}
const SEVERITIES: LogSeverity[] = ['critical', 'warning', 'success', 'info']

const severityOf = (l: LogEntry): LogSeverity => l.severity ?? 'info'

type Tab = 'activity' | 'logins'

export default function AdminLogs() {
  const { logs, clearLogs, toast, loginHistory, clearLoginHistory } = useStore()
  const [tab, setTab] = useState<Tab>('activity')
  const [q, setQ] = useState('')
  const [sev, setSev] = useState<'' | LogSeverity>('')
  const [section, setSection] = useState('')
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [confirming, setConfirming] = useState(false)
  const [confirmingLogins, setConfirmingLogins] = useState(false)

  const sections = useMemo(
    () => Array.from(new Set(logs.map((l) => l.section).filter((s): s is string => !!s))).sort(),
    [logs],
  )

  const severityCounts = useMemo(() => {
    const c: Record<LogSeverity, number> = { info: 0, success: 0, warning: 0, critical: 0 }
    for (const l of logs) c[severityOf(l)]++
    return c
  }, [logs])

  const filteredLogs = useMemo(() => {
    const s = q.toLowerCase()
    return logs.filter((l) => {
      if (sev && severityOf(l) !== sev) return false
      if (section && l.section !== section) return false
      if (!s) return true
      const hay = (
        l.user + ' ' + l.action + ' ' + l.detail + ' ' + (l.ip ?? '') + ' ' + (l.role ?? '') +
        ' ' + (l.target ?? '') + ' ' + Object.values(l.meta ?? {}).join(' ')
      ).toLowerCase()
      return hay.includes(s)
    })
  }, [logs, q, sev, section])

  const filteredLogins = useMemo(() => {
    const s = q.toLowerCase()
    if (!s) return loginHistory
    return loginHistory.filter((l) => (l.email + ' ' + l.ip + ' ' + l.method).toLowerCase().includes(s))
  }, [loginHistory, q])

  const failedLogins = loginHistory.filter((l) => !l.ok).length

  /* CSV export of the filtered activity list (Phase 3) */
  const exportCsv = () => {
    const esc = (v: string | number | null | undefined) => {
      const s = v == null ? '' : String(v)
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
    }
    const header = 'time,user,role,section,action,severity,target,detail,ip,changes,meta'
    const rows = filteredLogs.map((l) => [
      l.ts, l.user, l.role ?? '', l.section ?? '', l.action, severityOf(l), l.target ?? '', l.detail, l.ip ?? '',
      (l.changes ?? []).map((c) => `${c.field}: ${c.from ?? '—'} → ${c.to ?? '—'}`).join(' | '),
      Object.entries(l.meta ?? {}).map(([k, v]) => `${k}=${v}`).join(' | '),
    ].map(esc).join(','))
    const csv = [header, ...rows].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `activity-log-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast(`Exported ${filteredLogs.length} entries to CSV`)
  }

  const hasRich = (l: LogEntry) => !!(l.changes?.length || l.meta || l.role || l.target || l.section)

  return (
    <div className="space-y-6">
      <PageHead
        title="Activity & Security Logs"
        sub={`${logs.length} activity entries · ${loginHistory.length} login events with IP tracking`}
        action={
          <div className="flex gap-2">
            {tab === 'activity' && (
              <button onClick={exportCsv} disabled={filteredLogs.length === 0} className="btn btn-dark !py-2.5">
                <Download size={14} /> Export CSV
              </button>
            )}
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

      {/* severity counters (Phase 3) */}
      {tab === 'activity' && (
        <div className="flex flex-wrap gap-2">
          {SEVERITIES.map((s) => (
            <button
              key={s}
              onClick={() => setSev(sev === s ? '' : s)}
              className={cx('chip border capitalize', sev === s ? 'border-zred bg-zred text-white' : SEVERITY_STYLES[s], 'border-line')}
            >
              <span className={cx('h-1.5 w-1.5 rounded-full', SEVERITY_DOT[s])} /> {s} · {severityCounts[s]}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-2">
          <button onClick={() => setTab('activity')} className={cx('chip flex items-center gap-2 border', tab === 'activity' ? 'border-zred bg-zred text-white' : 'border-line text-neutral-400 hover:text-white')}>
            <ScrollText size={13} /> Activity log
          </button>
          <button onClick={() => setTab('logins')} className={cx('chip flex items-center gap-2 border', tab === 'logins' ? 'border-zred bg-zred text-white' : 'border-line text-neutral-400 hover:text-white')}>
            <KeyRound size={13} /> Login history
          </button>
        </div>
        {tab === 'activity' && (
          <select value={sev} onChange={(e) => setSev(e.target.value as '' | LogSeverity)} className="field !w-40 !py-2 text-sm">
            <option value="">All severities</option>
            {SEVERITIES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
          </select>
        )}
        {tab === 'activity' && (
          <select value={section} onChange={(e) => setSection(e.target.value)} className="field !w-44 !py-2 text-sm">
            <option value="">All sections</option>
            {sections.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
        <div className="relative ml-auto w-72">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by user, action, target, IP…" className="field !pl-4 text-sm" />
        </div>
      </div>

      <div className="card flex items-center gap-3 p-4 text-sm text-neutral-400">
        <ShieldCheck size={16} className="shrink-0 text-zred" />
        {tab === 'activity'
          ? 'Every entry captures the acting role, admin section, before→after diffs and metadata — click a row to expand it. Data persists in browser localStorage; clearing site data resets the demo.'
          : `Every sign-in attempt (admin console and storefront) is recorded with a simulated IP. ${failedLogins} failed attempt${failedLogins === 1 ? '' : 's'} on record.`}
      </div>

      {tab === 'activity' && (
        <TableWrap sticky>
          <thead>
            <tr className="border-b border-line"><TH>Time</TH><TH>User / Role</TH><TH>IP</TH><TH>Action</TH><TH>Severity</TH><TH>Detail</TH></tr>
          </thead>
          <tbody>
            {filteredLogs.map((l) => {
              const rich = hasRich(l)
              const expanded = !!open[l.id]
              return (
                <LogRow
                  key={l.id}
                  log={l}
                  expanded={expanded}
                  expandable={rich}
                  onToggle={() => rich && setOpen((prev) => ({ ...prev, [l.id]: !prev[l.id] }))}
                />
              )
            })}
            {filteredLogs.length === 0 && (
              <EmptyRow colSpan={6}>
                <EmptyState icon={ScrollText} compact title="No matching activity" desc={q || sev || section ? 'Adjust the filters to see more entries.' : 'Make a change in any admin module and it will appear here.'} />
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

/* ---------- Activity log 2.0 — one entry: main row + expandable diff panel ---------- */
function LogRow({ log: l, expanded, expandable, onToggle }: {
  log: LogEntry
  expanded: boolean
  expandable: boolean
  onToggle: () => void
}) {
  const sev = severityOf(l)
  return (
    <>
      <tr
        onClick={expandable ? onToggle : undefined}
        className={cx('border-b border-line/50', expandable ? 'cursor-pointer' : '', 'hover:bg-panel/50')}
      >
        <TD className="whitespace-nowrap align-top">
          <span className="block text-xs text-neutral-500">{formatDateTime(l.ts)}</span>
          <span className="block text-[11px] text-neutral-600">{relTime(l.ts)}</span>
        </TD>
        <TD className="align-top">
          <span className="block text-xs">{l.user}</span>
          {l.role && <span className="block text-[11px] text-neutral-500">{l.role}</span>}
        </TD>
        <TD className="align-top"><span className="inline-flex items-center gap-1.5 num-font text-xs text-neutral-400"><Globe size={11} /> {l.ip ?? '—'}</span></TD>
        <TD className="align-top"><span className={cx('chip', ACTION_COLORS[l.action] ?? 'bg-white/10 text-neutral-300')}>{l.action}</span></TD>
        <TD className="align-top">
          <span className={cx('chip', SEVERITY_STYLES[sev])}>
            <span className={cx('h-1.5 w-1.5 rounded-full', SEVERITY_DOT[sev])} /> {sev}
          </span>
        </TD>
        <TD className="align-top text-neutral-300">
          <span className="inline-flex items-start gap-2">
            {expandable && (expanded ? <ChevronDown size={13} className="mt-1 shrink-0 text-neutral-500" /> : <ChevronRight size={13} className="mt-1 shrink-0 text-neutral-500" />)}
            <span>
              {l.target && <span className="num-font mr-1.5 text-xs text-neutral-500">[{l.target}]</span>}
              {l.detail}
            </span>
          </span>
        </TD>
      </tr>
      {expanded && (
        <tr className="border-b border-line/50 bg-charcoal/60">
          <TD colSpan={6} className="px-10 py-4">
            <div className="grid gap-4 md:grid-cols-2">
              {!!l.changes?.length && (
                <div>
                  <p className="font-cond text-[10px] uppercase tracking-[0.3em] text-neutral-500">Before → after</p>
                  <table className="mt-2 w-full border border-line text-xs">
                    <thead>
                      <tr className="bg-panel">
                        <th className="px-2.5 py-1.5 text-left font-cond text-[10px] uppercase tracking-widest text-neutral-500">Field</th>
                        <th className="px-2.5 py-1.5 text-left font-cond text-[10px] uppercase tracking-widest text-neutral-500">From</th>
                        <th className="px-2.5 py-1.5 text-left font-cond text-[10px] uppercase tracking-widest text-neutral-500">To</th>
                      </tr>
                    </thead>
                    <tbody>
                      {l.changes.map((c, i) => (
                        <tr key={i} className="border-t border-line/60">
                          <td className="px-2.5 py-1.5 font-medium text-white">{c.field}</td>
                          <td className="px-2.5 py-1.5 text-neutral-400 line-through">{c.from ?? '—'}</td>
                          <td className="px-2.5 py-1.5 text-emerald-400">{c.to ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className={cx('grid gap-3', !l.changes?.length && 'md:col-span-2')}>
                <div className="flex flex-wrap gap-x-8 gap-y-2 text-xs">
                  {l.section && <span className="text-neutral-400">Section: <b className="text-white">{l.section}</b></span>}
                  {l.role && <span className="text-neutral-400">Role: <b className="text-white">{l.role}</b></span>}
                  {l.target && <span className="text-neutral-400">Target: <b className="num-font text-white">{l.target}</b></span>}
                  <span className="text-neutral-400">Severity: <b className="text-white capitalize">{sev}</b></span>
                </div>
                {l.meta && Object.keys(l.meta).length > 0 && (
                  <div>
                    <p className="font-cond text-[10px] uppercase tracking-[0.3em] text-neutral-500">Metadata</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {Object.entries(l.meta).map(([k, v]) => (
                        <span key={k} className="chip border border-line bg-panel text-[10px] normal-case tracking-normal text-neutral-300">{k}: <b className="num-font text-white">{String(v)}</b></span>
                      ))}
                    </div>
                  </div>
                )}
                {!l.changes?.length && !l.meta && (
                  <p className="text-xs text-neutral-500">Legacy entry — recorded before the structured log format; only the summary line is available.</p>
                )}
              </div>
            </div>
          </TD>
        </tr>
      )}
    </>
  )
}
