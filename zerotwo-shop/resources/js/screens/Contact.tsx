import React, { useState } from 'react'
import { MapPin, Phone, Mail, Clock, MessageCircle, Send } from 'lucide-react'
import { useStore } from '../lib/store'

export default function Contact() {
  const { toast } = useStore()
  const [sent, setSent] = useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData(e.target as HTMLFormElement)
    if (!fd.get('name') || !fd.get('email') || !fd.get('message')) { toast('Please fill all required fields', 'warn'); return }
    setSent(true)
    toast('Message sent — our team replies within 24h (demo)')
    ;(e.target as HTMLFormElement).reset()
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-14">
      <span className="section-label">Contact us</span>
      <h1 className="h-display mt-3 text-4xl md:text-6xl">Talk To <span className="text-zred">The Team</span></h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-400">
        Sizing question, bulk club order, or a print that did not arrive perfect? Message us — a real human from the Gulshan studio replies within 24 hours.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[380px_1fr]">
        <div className="space-y-4">
          {[
            [MapPin, 'Flagship studio', 'Level 3, Gulshan-1, Dhaka 1212\nOpen for pickup & exchanges'],
            [Phone, 'Hotline', '+880 1700-000000\n9 AM – 10 PM, every day'],
            [Mail, 'Email', 'support@zerotwoshop.com\nReplies within 24 hours'],
            [MessageCircle, 'WhatsApp', '+880 1700-000000\nFastest for order questions'],
          ].map(([Icon, t, d]: any) => (
            <div key={t} className="card flex gap-4 p-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center bg-zred/15 text-zred"><Icon size={19} /></span>
              <div>
                <div className="font-cond font-semibold uppercase tracking-wider">{t}</div>
                <div className="mt-1 whitespace-pre-line text-sm text-neutral-400">{d}</div>
              </div>
            </div>
          ))}
          <div className="card flex items-center gap-3 p-5 text-sm text-neutral-400">
            <Clock size={18} className="text-zred" />
            Custom printing cut-off: <b className="text-white">4:00 PM daily</b> for same-day dispatch.
          </div>
        </div>

        <form onSubmit={submit} className="card h-fit p-6 md:p-8">
          <h2 className="font-display text-2xl">SEND A MESSAGE</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-neutral-500">Your name *</label>
              <input name="name" className="field" placeholder="Full name" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-neutral-500">Email *</label>
              <input name="email" type="email" className="field" placeholder="you@example.com" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs text-neutral-500">Topic</label>
              <select name="topic" className="field">
                <option>Order question</option>
                <option>Size & fit advice</option>
                <option>Bulk / club order</option>
                <option>Exchange request</option>
                <option>Something else</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs text-neutral-500">Message *</label>
              <textarea name="message" rows={6} className="field resize-none" placeholder="Tell us what you need…" />
            </div>
          </div>
          <button className="btn btn-red mt-6 !px-8">Send message <Send size={15} /></button>
          {sent && <p className="mt-3 text-sm text-emerald-400">✓ Message received (demo only — nothing was actually sent).</p>}
        </form>
      </div>
    </div>
  )
}
