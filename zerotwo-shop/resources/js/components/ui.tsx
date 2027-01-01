/**
 * Shared UI primitives used by both the storefront and the admin console.
 *
 * Phase 1 additions: ConfirmDialog (destructive-action confirmations),
 * EmptyState (consistent empty results), Field (labelled form field) and
 * Drawer (side slide-over panel). They follow the existing design language:
 * sharp corners, charcoal panels, `border-line`, zred accents.
 */
import React, { useEffect } from 'react'
import { X, AlertTriangle, Inbox } from 'lucide-react'
import { cx } from '../lib/utils'

/* ------------------------------------------------------------------ */
/* ConfirmDialog — blocks destructive actions until confirmed          */
/* ------------------------------------------------------------------ */

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Delete', tone = 'danger' }: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmLabel?: string
  tone?: 'danger' | 'default'
}) {
  useEffect(() => {
    if (!open) return
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[95] grid place-items-center p-4" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md border border-line bg-charcoal p-6 shadow-2xl">
        <div className="flex items-start gap-4">
          <span className={cx('grid h-11 w-11 shrink-0 place-items-center',
            tone === 'danger' ? 'bg-zred/15 text-zred' : 'bg-white/10 text-neutral-200')}>
            <AlertTriangle size={20} />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-lg">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-neutral-400">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onClose} className="btn btn-ghost">Cancel</button>
          <button
            onClick={onConfirm}
            autoFocus
            className={cx('btn', tone === 'danger' ? 'btn-red' : 'btn-red')}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* EmptyState — consistent empty results for tables, lists and pages   */
/* ------------------------------------------------------------------ */

export function EmptyState({ icon: Icon = Inbox, title, desc, action, compact, className }: {
  icon?: React.ElementType
  title: string
  desc?: string
  action?: React.ReactNode
  compact?: boolean
  className?: string
}) {
  return (
    <div className={cx('flex flex-col items-center text-center', compact ? 'p-6' : 'p-12', className)}>
      <span className={cx('grid place-items-center text-neutral-600', compact ? 'h-11 w-11' : 'h-14 w-14')}>
        <Icon size={compact ? 22 : 30} />
      </span>
      <p className={cx('mt-3 font-cond font-semibold uppercase tracking-wider', compact ? 'text-sm' : 'text-lg')}>{title}</p>
      {desc && <p className="mt-1 max-w-sm text-sm text-neutral-500">{desc}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Full-width table row that hosts an EmptyState inside a <tbody>. */
export function EmptyRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="p-0">
        {children}
      </td>
    </tr>
  )
}

/* ------------------------------------------------------------------ */
/* Field — labelled form field with optional hint and inline error     */
/* ------------------------------------------------------------------ */

export function Field({ label, hint, error, required, children, className }: {
  label: string
  hint?: string
  error?: string
  required?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs text-neutral-500">
        {label}
        {required && <span className="ml-1 text-zred">*</span>}
        {hint && <span className="ml-2 normal-case text-neutral-600">{hint}</span>}
      </label>
      {children}
      {error && <p className="mt-1.5 text-xs font-medium text-zred">{error}</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Drawer — right-side slide-over panel for detail views               */
/* ------------------------------------------------------------------ */

export function Drawer({ open, onClose, title, children, wide }: {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [open, onClose])

  return (
    <div className={cx('fixed inset-0 z-[85] transition-all', open ? 'visible' : 'invisible')}>
      <div
        className={cx('absolute inset-0 bg-black/75 backdrop-blur-sm transition-opacity', open ? 'opacity-100' : 'opacity-0')}
        onClick={onClose}
      />
      <aside
        className={cx(
          'absolute inset-y-0 right-0 flex w-full flex-col border-l border-line bg-charcoal shadow-2xl transition-transform duration-300',
          wide ? 'max-w-2xl' : 'max-w-lg',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h3 className="font-display text-lg">{title}</h3>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center border border-line text-neutral-400 hover:text-white" aria-label="Close panel">
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </aside>
    </div>
  )
}
