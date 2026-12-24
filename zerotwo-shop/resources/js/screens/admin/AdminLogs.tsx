import { ScrollText, Trash2, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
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
}

export default function AdminLogs() {
  const { logs, clearLogs, toast } = useStore()
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="space-y-6">
      <PageHead
        title="Activity Logs"
        sub={`${logs.length} entries — every admin action in this demo session`}
        action={
          <button onClick={() => setConfirming(true)} disabled={logs.length === 0} className="btn btn-dark !py-2.5">
            <Trash2 size={14} /> Clear log
          </button>
        }
      />

      <div className="card flex items-center gap-3 p-4 text-sm text-neutral-400">
        <ShieldCheck size={16} className="text-zred" />
        Logs persist in browser localStorage — clearing site data resets the demo.
      </div>

      <TableWrap>
        <thead>
          <tr className="border-b border-line"><TH>Time</TH><TH>User</TH><TH>Action</TH><TH>Detail</TH></tr>
        </thead>
        <tbody>
          {logs.map((l) => (
            <tr key={l.id} className="border-b border-line/50 hover:bg-panel/50">
              <TD className="whitespace-nowrap text-xs text-neutral-500">{formatDateTime(l.ts)}</TD>
              <TD className="text-xs">{l.user}</TD>
              <TD><span className={cx('chip', ACTION_COLORS[l.action] ?? 'bg-white/10 text-neutral-300')}>{l.action}</span></TD>
              <TD className="text-neutral-300">{l.detail}</TD>
            </tr>
          ))}
          {logs.length === 0 && (
            <EmptyRow colSpan={4}>
              <EmptyState icon={ScrollText} compact title="No activity recorded yet" desc="Make a change in any admin module and it will appear here." />
            </EmptyRow>
          )}
        </tbody>
      </TableWrap>

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => { clearLogs(); toast('Activity log cleared'); setConfirming(false) }}
        title="Clear the activity log?"
        message={`All ${logs.length} entries will be removed from this browser. New actions will start recording again immediately.`}
        confirmLabel="Clear log"
      />
    </div>
  )
}
