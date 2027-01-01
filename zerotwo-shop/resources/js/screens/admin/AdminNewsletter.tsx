import {  useState  } from 'react'
import { Mail, Trash2, Download, Search, Inbox } from 'lucide-react'
import { useStore } from '../../lib/store'
import { formatDate } from '../../lib/utils'
import { PageHead, TH, TD, TableWrap, ConfirmDialog, EmptyState, EmptyRow } from './ui'

export default function AdminNewsletter() {
  const { newsletter, removeNewsletter, toast } = useStore()
  const [q, setQ] = useState('')
  const [confirming, setConfirming] = useState<{ id: string; email: string } | null>(null)
  const list = newsletter.filter((n) => n.email.includes(q.toLowerCase()))

  const exportCsv = () => {
    const csv = 'email,subscribed_at\n' + newsletter.map((n) => `${n.email},${n.ts}`).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'zerotwo-newsletter.csv'
    a.click()
    URL.revokeObjectURL(url)
    toast('Subscriber list exported (CSV)')
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Newsletter Management"
        sub={`${newsletter.length} subscribers of the ZeroTwo family`}
        action={<button onClick={exportCsv} className="btn btn-dark !py-2.5"><Download size={14} /> Export CSV</button>}
      />

      <div className="card flex items-center gap-4 p-5">
        <span className="grid h-12 w-12 place-items-center bg-zred/15 text-zred"><Mail size={20} /></span>
        <div className="flex-1">
          <div className="font-cond font-semibold uppercase tracking-wider">Subscribers snapshot</div>
          <div className="text-sm text-neutral-400">
            {newsletter.filter((n) => n.ts >= '2025-11-15').length} joined in the last 30 days · open rate (demo): 62%
          </div>
        </div>
        <div className="num-font text-3xl text-zred">{newsletter.length}</div>
      </div>

      <div className="relative max-w-md">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search emails…" className="field !pl-10" />
      </div>

      <TableWrap>
        <thead>
          <tr className="border-b border-line"><TH>Email</TH><TH>Subscribed</TH><TH>Status</TH><TH></TH></tr>
        </thead>
        <tbody>
          {list.length === 0 && (
            <EmptyRow colSpan={4}>
              <EmptyState icon={Inbox} compact title={q ? 'No subscribers match' : 'No subscribers yet'}
                desc={q ? 'Try a different search term.' : 'Storefront visitors will appear here when they join the newsletter.'} />
            </EmptyRow>
          )}
          {list.map((n) => (
            <tr key={n.id} className="border-b border-line/50 hover:bg-panel/50">
              <TD className="text-white">{n.email}</TD>
              <TD className="text-xs">{formatDate(n.ts)}</TD>
              <TD><span className="chip bg-emerald-500/15 text-emerald-400">Opted in</span></TD>
              <TD className="text-right">
                <button onClick={() => setConfirming({ id: n.id, email: n.email })} className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-zred"><Trash2 size={13} /> Remove</button>
              </TD>
            </tr>
          ))}
        </tbody>
      </TableWrap>

      <ConfirmDialog
        open={!!confirming}
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          if (!confirming) return
          removeNewsletter(confirming.id)
          toast(`${confirming.email} removed`)
          setConfirming(null)
        }}
        title="Remove this subscriber?"
        message={`${confirming?.email ?? ''} will be removed from the newsletter list. They can subscribe again from the storefront footer.`}
        confirmLabel="Remove subscriber"
      />
    </div>
  )
}
