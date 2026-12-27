import { Link } from '../lib/router'
import { Target, Gem, Users, Store, Flame, ArrowRight } from 'lucide-react'
import { useReveal } from '../hooks/useReveal'

export default function About() {
  const ref = useReveal<HTMLDivElement>()
  return (
    <div ref={ref}>
      {/* hero */}
      <section className="relative overflow-hidden">
        <img src="/img/story.jpg" alt="ZeroTwo supporters" className="absolute inset-0 h-full w-full object-cover object-[center_30%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/40" />
        <div className="relative mx-auto max-w-7xl px-4 py-24 md:px-6 md:py-36">
          <span className="section-label">About ZeroTwo Shop</span>
          <h1 className="h-display mt-4 max-w-2xl text-5xl md:text-7xl">Built By Fans,<br /><span className="text-zred">For Fans</span></h1>
        </div>
      </section>

      <section ref={ref} className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-20">
        <div className="reveal grid grid-cols-1 gap-10 lg:grid-cols-[1.15fr_1fr]">
          <div className="space-y-5 text-[15px] leading-relaxed text-neutral-300">
            <p>
              ZERO TWO SHOP started in a Dhaka university dorm with one belief: a fan in Mirpur deserves the same quality shirt as a fan in Madrid. We were tired of thin fabric, crooked crests and prints that cracked after two washes — so we built the store we always wanted to buy from.
            </p>
            <p>
              Today we stock 25/26 kits from the biggest clubs on the planet, national team shirts from six continents, the full Cricket World Cup line-up, and a hand-picked retro archive. Every jersey is quality-checked in our Gulshan studio, pressed with your name and number, and shipped nationwide in 1–4 days.
            </p>
            <p>
              We print, pack and dispatch from Dhaka — with bKash, Nagad, card and cash on delivery. No fakes, no “copy paste” quality, no excuses. Wear the game.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              [Flame, '2022', 'Founded in Dhaka'],
              [Users, '18,000+', 'Orders delivered'],
              [Gem, '56+', 'Kits curated'],
              [Store, '64', 'Districts served'],
            ].map(([Icon, v, l]: any) => (
              <div key={l} className="card p-6">
                <Icon size={22} className="text-zred" />
                <div className="num-font mt-4 text-3xl">{v}</div>
                <div className="mt-1 font-cond text-[11px] uppercase tracking-[0.2em] text-neutral-500">{l}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="reveal mt-16 grid gap-6 md:grid-cols-3">
          {[
            [Target, 'Our mission', 'Make premium, officially-inspired fan kits accessible to every supporter in Bangladesh — at honest prices, with print quality that survives a whole season.'],
            [Gem, 'Our standard', 'Micro-polyester performance fabric, heat-pressed crests, verified size charts and in-house customization within 24 hours.'],
            [Users, 'Our promise', 'Every order is inspected twice. If a kit is not perfect, we reprint or replace it. The ZeroTwo promise ships with every parcel.'],
          ].map(([Icon, t, d]: any) => (
            <div key={t} className="card p-7">
              <span className="grid h-12 w-12 place-items-center bg-zred text-white"><Icon size={22} /></span>
              <h3 className="mt-5 font-cond text-lg font-bold uppercase tracking-wider">{t}</h3>
              <p className="mt-3 text-sm leading-relaxed text-neutral-400">{d}</p>
            </div>
          ))}
        </div>

        <div className="reveal mt-16 card flex flex-col items-center gap-4 bg-gradient-to-r from-zred/20 to-panel p-10 text-center md:flex-row md:justify-between md:text-left">
          <div>
            <h3 className="h-display text-3xl">Ready to wear the game?</h3>
            <p className="mt-1.5 text-sm text-neutral-300">56 kits live. Custom printing free over ৳2,500.</p>
          </div>
          <Link to="/shop" className="btn btn-red !px-8">Shop the collection <ArrowRight size={15} /></Link>
        </div>
      </section>
    </div>
  )
}
