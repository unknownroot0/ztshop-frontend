import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Search, ShoppingCart, Package } from 'lucide-react'
import { useNavigate } from '../../lib/router'
import { useStore } from '../../lib/store'
import { cx } from '../../lib/utils'

/* Phase 3 — quick-jump palette: ⌘K / Ctrl-K opens a searchable overlay to
   jump straight to an admin section, an order ID or a product. */
export default function QuickJump({ sections, open, setOpen }: {
  sections: { to: string; label: string; icon: React.ElementType }[]
  open: boolean
  setOpen: (v: boolean) => void
}) {
  const { orders, products } = useStore()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  /* global ⌘K / Ctrl-K toggle */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(!open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  /* reset + focus on open */
  useEffect(() => {
    if (open) {
      setQ('')
      setActive(0)
      const t = setTimeout(() => inputRef.current?.focus(), 10)
      return () => clearTimeout(t)
    }
  }, [open])

  type Item = { key: string; icon: React.ElementType; label: string; hint: string; go: () => void }

  const items = useMemo<Item[]>(() => {
    const s = q.trim().toLowerCase()
    const sec: Item[] = sections.map((n) => ({
      key: `s-${n.to}`, icon: n.icon, label: n.label, hint: 'Section',
      go: () => navigate(n.to),
    }))
    const ords: Item[] = orders.slice(0, 60).map((o) => ({
      key: `o-${o.id}`, icon: ShoppingCart, label: o.id, hint: `${o.email} · ${o.status}`,
      go: () => navigate(`/admin/orders?q=${encodeURIComponent(o.id)}`),
    }))
    const prods: Item[] = products.map((p) => ({
      key: `p-${p.id}`, icon: Package, label: p.name, hint: 'Product',
      go: () => navigate(`/admin/products?q=${encodeURIComponent(p.name)}`),
    }))
    const all = [...sec, ...ords, ...prods]
    if (!s) return [...sec.slice(0, 8), ...ords.slice(0, 5), ...prods.slice(0, 5)]
    return all
      .filter((it) => (it.label + ' ' + it.hint).toLowerCase().includes(s))
      .slice(0, 14)
  }, [q, sections, orders, products, navigate])

  /* keep the highlighted row in view + reset selection when the query changes */
  useEffect(() => setActive(0), [q])
  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active, items])

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); items[active]?.go(); setOpen(false) }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false) }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70] bg-black/60 px-4 pt-[12vh] backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div className="mx-auto w-full max-w-xl overflow-hidden border border-line bg-charcoal shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={16} className="shrink-0 text-neutral-500" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onInputKey}
            placeholder="Jump to a section, order ID or product…"
            className="w-full bg-transparent py-4 text-sm text-white placeholder:text-neutral-500 outline-none"
          />
          <span className="chip shrink-0 border border-line text-[10px] text-neutral-500">esc</span>
        </div>
        <div ref={listRef} className="max-h-80 overflow-y-auto p-2">
          {items.length === 0 && (
            <p className="px-3 py-8 text-center text-xs text-neutral-500">No matching section, order or product.</p>
          )}
          {items.map((it, i) => (
            <button
              key={it.key}
              onMouseEnter={() => setActive(i)}
              onClick={() => { it.go(); setOpen(false) }}
              className={cx(
                'flex w-full items-center gap-3 px-3 py-2.5 text-left text-[13px]',
                i === active ? 'bg-zred text-white' : 'text-neutral-300 hover:bg-panel',
              )}
            >
              <it.icon size={15} className={cx('shrink-0', i === active ? 'text-white' : 'text-neutral-500')} />
              <span className="min-w-0 flex-1 truncate">{it.label}</span>
              <span className={cx('shrink-0 font-cond text-[10px] uppercase tracking-widest', i === active ? 'text-white/80' : 'text-neutral-600')}>
                {it.hint}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-[10px] text-neutral-600">
          <span>↑↓ navigate</span>
          <span>↵ open</span>
          <span>esc close</span>
          <span className="ml-auto">⌘K / Ctrl-K</span>
        </div>
      </div>
    </div>
  )
}
