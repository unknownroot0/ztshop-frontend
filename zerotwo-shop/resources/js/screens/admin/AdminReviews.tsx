import {  useState  } from 'react'
import { EyeOff, Eye, Trash2, Search, MessageSquareX } from 'lucide-react'
import { useStore } from '../../lib/store'
import { formatDate } from '../../lib/utils'
import RatingStars from '../../components/RatingStars'
import { PageHead, TH, TD, TableWrap, ConfirmDialog, EmptyState, EmptyRow } from './ui'

export default function AdminReviews() {
  const { allReviews, hiddenReviewIds, products, deleteReview, setReviewVisible, toast } = useStore()
  const [q, setQ] = useState('')
  const [confirming, setConfirming] = useState<{ id: string; title: string } | null>(null)
  const list = allReviews.filter((r) => {
    const p = products.find((x) => x.id === r.productId)
    const s = q.toLowerCase()
    return !s || (r.name + r.title + (p?.name ?? '')).toLowerCase().includes(s)
  })

  return (
    <div className="space-y-6">
      <PageHead title="Reviews Management" sub="Moderate product reviews shown on the storefront." />

      <div className="relative max-w-md">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reviews…" className="field !pl-10" />
      </div>

      <TableWrap>
        <thead>
          <tr className="border-b border-line"><TH>Product</TH><TH>Reviewer</TH><TH>Rating</TH><TH>Title</TH><TH>Verified</TH><TH>Date</TH><TH></TH></tr>
        </thead>
        <tbody>
          {list.map((r) => {
            const p = products.find((x) => x.id === r.productId)
            return (
              <tr key={r.id} className="border-b border-line/50 hover:bg-panel/50">
                <TD>
                  <div className="max-w-44 truncate font-medium text-white">{p?.name ?? r.productId}</div>
                </TD>
                <TD>
                  <div>{r.name}</div>
                  <div className="max-w-52 truncate text-xs text-neutral-500">{r.body}</div>
                </TD>
                <TD><RatingStars rating={r.rating} size={12} /> <span className="ml-1 text-xs">{r.rating}/5</span></TD>
                <TD className="max-w-40 truncate">
                  {r.title}
                  {hiddenReviewIds.includes(r.id) && <span className="chip ml-2 bg-amber-500/15 text-amber-400">Hidden</span>}
                </TD>
                <TD>
                  <span className={r.verified ? 'chip bg-emerald-500/15 text-emerald-400' : 'chip bg-white/5 text-neutral-400'}>
                    {r.verified ? 'Verified' : 'Guest'}
                  </span>
                </TD>
                <TD className="text-xs">{formatDate(r.date)}</TD>
                <TD>
                  <div className="flex justify-end gap-1.5">
                    <button onClick={() => { setReviewVisible(r.id, false); toast('Review hidden from storefront') }} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-amber-400" title="Hide"><EyeOff size={14} /></button>
                    <button onClick={() => { setReviewVisible(r.id, true); toast('Review visible again') }} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-emerald-400" title="Show"><Eye size={14} /></button>
                    <button onClick={() => setConfirming({ id: r.id, title: r.title })} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-zred" title="Delete"><Trash2 size={14} /></button>
                  </div>
                </TD>
              </tr>
            )
          })}
          {list.length === 0 && (
            <EmptyRow colSpan={7}>
              <EmptyState icon={MessageSquareX} compact title="No reviews found" desc="Try a different search term. Customer reviews appear here after purchase." />
            </EmptyRow>
          )}
        </tbody>
      </TableWrap>

      <ConfirmDialog
        open={!!confirming}
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          if (!confirming) return
          deleteReview(confirming.id)
          toast('Review deleted')
          setConfirming(null)
        }}
        title="Delete this review?"
        message={`“${confirming?.title ?? ''}” will be permanently removed from the storefront and the moderation list.`}
        confirmLabel="Delete review"
      />
    </div>
  )
}
