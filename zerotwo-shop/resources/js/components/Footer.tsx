import React, { useEffect, useState } from 'react'
import { Link } from '../lib/router'
import { ArrowRight, MapPin, Phone, Mail } from 'lucide-react'
import { useStore } from '../lib/store'
import { CATEGORIES } from '../lib/data'
import { cx } from '../lib/utils'

const SOCIALS = [
  { label: 'Facebook', d: 'M14 7h3V3h-3c-2.8 0-5 2.2-5 5v3H6v4h3v9h4v-9h3.2l.8-4H13V8c0-.6.4-1 1-1z' },
  { label: 'Instagram', d: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2zM17.6 6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z' },
  { label: 'YouTube', d: 'M22 12s0-3.3-.4-4.9a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.3a2.5 2.5 0 0 0-1.8 1.8C2 8.7 2 12 2 12s0 3.3.4 4.9c.2.9.9 1.6 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.3a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.9.4-4.9zM10 9l5.2 3L10 15V9z' },
  { label: 'X', d: 'M4 3h4.6l4.2 6 5-6H21l-6.7 8L21 21h-4.6l-4.5-6.4L6.4 21H3.7l7-8.4L4 3z' },
]

const CLUB_LINKS = ['FC Barcelona', 'Real Madrid', 'Manchester United', 'Liverpool FC', 'Arsenal FC', 'Chelsea FC', 'Paris Saint-Germain', 'Bayern Munich']

/* Rotating motto collection (Phase 3) — fades through the active admin-managed mottos. */
function MottoBand() {
  const { mottos } = useStore()
  const active = mottos.filter((m) => m.active)
  const [idx, setIdx] = useState(0)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (active.length <= 1) return
    const t = setInterval(() => {
      setVisible(false)
      setTimeout(() => { setIdx((i) => (i + 1) % active.length); setVisible(true) }, 350)
    }, 4200)
    return () => clearInterval(t)
  }, [active.length])

  if (!active.length) return null
  return (
    <div className="border-b border-line bg-charcoal/60">
      <div className="mx-auto max-w-7xl px-4 py-3 text-center md:px-6">
        <p
          className={cx('font-cond text-[13px] font-semibold uppercase tracking-[0.3em] text-neutral-400 transition-opacity duration-300', visible ? 'opacity-100' : 'opacity-0')}
          key={active[idx % active.length]?.id}
        >
          <span className="mr-2 text-zred">“</span>{active[idx % active.length]?.text}<span className="ml-2 text-zred">”</span>
        </p>
        {active.length > 1 && (
          <div className="mt-1.5 flex items-center justify-center gap-1.5">
            {active.map((m, i) => (
              <span key={m.id} className={cx('h-1 rounded-full transition-all', i === idx % active.length ? 'w-4 bg-zred' : 'w-1 bg-line')} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function Footer() {
  const { subscribeNewsletter, toast } = useStore()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const r = subscribeNewsletter(email)
    if (r.ok) { toast('Subscribed! Welcome to the ZeroTwo family.'); setSent(true); setEmail('') }
    else toast(r.error ?? 'Could not subscribe', 'warn')
  }

  return (
    <footer className="border-t border-line bg-charcoal">
      <MottoBand />
      {/* newsletter band */}
      <div className="border-b border-line bg-panel">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-6">
          <div>
            <h3 className="h-display text-2xl md:text-3xl">Join the <span className="text-zred">ZeroTwo</span> family</h3>
            <p className="mt-1.5 max-w-md text-sm text-neutral-400">Drop collection alerts, 25/26 kit restocks and subscriber-only promo codes straight to your inbox.</p>
          </div>
          <form onSubmit={submit} className="flex w-full max-w-md">
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="your@email.com"
              className="field !py-3.5 flex-1"
              aria-label="Email address"
            />
            <button className="btn btn-red !px-5 !py-3.5">Subscribe <ArrowRight size={15} /></button>
          </form>
          {sent && <p className="text-xs text-zred">Check your inbox — welcome aboard.</p>}
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-10 px-4 py-12 md:grid-cols-4 md:px-6 lg:grid-cols-5">
        <div className="col-span-2 lg:col-span-2">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center bg-zred font-display text-xl">Z2</span>
            <span className="leading-none">
              <span className="block font-display text-xl">ZERO TWO</span>
              <span className="block font-cond text-[10px] font-semibold uppercase tracking-[0.42em] text-zred">Shop · Bangladesh</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-neutral-400">
            Bangladesh's premium destination for club, national and cricket jerseys. Every shirt is quality-checked, print-ready and shipped with the ZeroTwo promise — wear the game, your way.
          </p>
          <div className="mt-5 flex gap-2">
            {SOCIALS.map((s) => (
              <a key={s.label} href="#" aria-label={s.label} className="grid h-10 w-10 place-items-center border border-line text-neutral-400 transition-all hover:border-zred hover:bg-zred hover:text-white">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d={s.d} /></svg>
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-cond text-sm font-semibold uppercase tracking-widest text-white">Collections</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-neutral-400">
            {CATEGORIES.map((c) => (
              <li key={c.id}><Link to={`/shop/${c.id}`} className="hover:text-zred">{c.name}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-cond text-sm font-semibold uppercase tracking-widest text-white">Top Clubs</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-neutral-400">
            {CLUB_LINKS.map((c) => (
              <li key={c}><Link to={`/shop/club?team=${encodeURIComponent(c)}`} className="hover:text-zred">{c}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-cond text-sm font-semibold uppercase tracking-widest text-white">Help</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-neutral-400">
            <li><Link to="/track-order" className="hover:text-zred">Track Order</Link></li>
            <li><Link to="/faq" className="hover:text-zred">FAQ</Link></li>
            <li><Link to="/contact" className="hover:text-zred">Contact Us</Link></li>
            <li><Link to="/about" className="hover:text-zred">About ZeroTwo</Link></li>
            <li><Link to="/account" className="hover:text-zred">My Account</Link></li>
          </ul>
          <ul className="mt-5 space-y-2 text-xs text-neutral-500">
            <li className="flex items-center gap-2"><Phone size={13} className="text-zred" /> +880 1700-000000</li>
            <li className="flex items-center gap-2"><Mail size={13} className="text-zred" /> support@zerotwoshop.com</li>
            <li className="flex items-center gap-2"><MapPin size={13} className="text-zred" /> Gulshan-1, Dhaka 1212</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-5 text-xs text-neutral-500 md:flex-row md:px-6">
          <p>© {new Date().getFullYear()} ZERO TWO SHOP. Design prototype — no real transactions or accounts are processed.</p>
          <div className="flex items-center gap-2">
            {['bKash', 'Nagad', 'VISA', 'Mastercard', 'COD'].map((p) => (
              <span key={p} className="border border-line bg-panel px-2.5 py-1 font-cond text-[10px] font-semibold uppercase tracking-wider text-neutral-300">{p}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
