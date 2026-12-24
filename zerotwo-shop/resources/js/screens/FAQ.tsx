import {  useState  } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ArrowRight } from 'lucide-react'
import { FAQS } from '../lib/data'
import { cx } from '../lib/utils'

const CATS = ['Orders & Pricing', 'Delivery', 'Sizes & Fit', 'Payments', 'Returns']

const CAT_MAP: Record<number, string> = {
  0: 'Orders & Pricing', 1: 'Orders & Pricing', 2: 'Sizes & Fit', 3: 'Delivery', 4: 'Payments',
  5: 'Sizes & Fit', 6: 'Returns', 7: 'Orders & Pricing',
}

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(0)
  const [cat, setCat] = useState('All')
  const list = FAQS.map((f, i) => ({ ...f, cat: CAT_MAP[i] ?? 'Delivery' })).filter((f) => cat === 'All' || f.cat === cat)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-6 md:py-14">
      <div className="text-center">
        <span className="section-label justify-center">Help center</span>
        <h1 className="h-display mt-3 text-4xl md:text-6xl">Frequently Asked <span className="text-zred">Questions</span></h1>
        <p className="mx-auto mt-3 max-w-lg text-sm text-neutral-400">Everything about pricing, printing, sizes, delivery and returns. Still stuck? <Link to="/contact" className="text-zred underline underline-offset-4">Contact us</Link>.</p>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {['All', ...CATS].map((c) => (
          <button key={c} onClick={() => setCat(c)}
            className={cx('px-4 py-2 font-cond text-xs font-semibold uppercase tracking-widest transition-all border',
              cat === c ? 'border-zred bg-zred text-white' : 'border-line text-neutral-400 hover:text-white')}>
            {c}
          </button>
        ))}
      </div>

      <div className="mt-8 space-y-3">
        {list.map((f, i) => (
          <div key={f.q} className={cx('card overflow-hidden transition-all', open === i && 'border-zred/50')}>
            <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-4 p-5 text-left">
              <span className="font-cond text-[15px] font-semibold uppercase tracking-wide">{f.q}</span>
              <ChevronDown size={18} className={cx('shrink-0 text-zred transition-transform duration-300', open === i && 'rotate-180')} />
            </button>
            <div className={cx('grid transition-all duration-300', open === i ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
              <div className="overflow-hidden">
                <p className="border-t border-line px-5 py-4 text-sm leading-relaxed text-neutral-400">{f.a}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card mt-12 flex flex-col items-center gap-4 bg-gradient-to-r from-zred/15 to-panel p-8 text-center md:flex-row md:justify-between md:text-left">
        <div>
          <h3 className="h-display text-2xl">Still have a question?</h3>
          <p className="mt-1 text-sm text-neutral-400">Hotline open 9AM–10PM · replies within 24h.</p>
        </div>
        <Link to="/contact" className="btn btn-red">Contact support <ArrowRight size={15} /></Link>
      </div>
    </div>
  )
}
