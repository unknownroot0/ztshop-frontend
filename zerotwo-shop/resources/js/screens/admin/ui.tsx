import React from 'react'
import { X } from 'lucide-react'
import { cx } from '../../lib/utils'

export function Modal({ open, onClose, title, children, wide }: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[85] grid place-items-center p-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className={cx('relative max-h-[88vh] w-full overflow-y-auto border border-line bg-charcoal shadow-2xl', wide ? 'max-w-3xl' : 'max-w-lg')}>
        <div className="sticky top-0 flex items-center justify-between border-b border-line bg-charcoal px-6 py-4">
          <h3 className="font-display text-lg">{title}</h3>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center border border-line text-neutral-400 hover:text-white"><X size={16} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

export function StatCard({ icon: Icon, value, label, sub, tone }: {
  icon: React.ElementType; value: string | number; label: string; sub?: string; tone?: 'red' | 'plain'
}) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <span className={cx('grid h-10 w-10 place-items-center', tone === 'red' ? 'bg-zred text-white' : 'bg-zred/15 text-zred')}><Icon size={18} /></span>
        {sub && <span className="text-xs text-emerald-400">{sub}</span>}
      </div>
      <div className="num-font mt-4 text-2xl">{value}</div>
      <div className="mt-1 font-cond text-[11px] uppercase tracking-[0.2em] text-neutral-500">{label}</div>
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="inline-flex items-center gap-3">
      <span className={cx('relative h-6 w-11 rounded-full transition-colors', checked ? 'bg-zred' : 'bg-panel2')}>
        <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </span>
      {label && <span className="text-sm text-neutral-300">{label}</span>}
    </button>
  )
}

export function PageHead({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="h-display text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-neutral-400">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export const TH = ({ children, className }: { children?: React.ReactNode; className?: string }) => (
  <th className={cx('whitespace-nowrap px-4 py-3 text-left font-cond text-[11px] font-semibold uppercase tracking-widest text-neutral-500', className)}>{children}</th>
)

export const TD = ({ children, className, colSpan }: { children?: React.ReactNode; className?: string; colSpan?: number }) => (
  <td colSpan={colSpan} className={cx('px-4 py-3 text-sm text-neutral-300', className)}>{children}</td>
)

export function TableWrap({ children, sticky }: { children: React.ReactNode; sticky?: boolean }) {
  return (
    /* Phase 3 — `sticky` pins the header row while the table body scrolls inside the card */
    <div className={cx('card overflow-x-auto', sticky && 'table-sticky')}>
      <table className="w-full min-w-[640px] border-collapse">{children}</table>
    </div>
  )
}

/* Shared primitives (ConfirmDialog, EmptyState, EmptyRow, Field, Drawer)
   live in components/ui.tsx so the storefront and account area use the same
   kit; re-exported here so admin screens can keep importing from './ui'. */
export { ConfirmDialog, EmptyState, EmptyRow, Field, Drawer } from '../../components/ui'
