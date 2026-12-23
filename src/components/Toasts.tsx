import { useStore } from '../lib/store'
import { cx } from '../lib/utils'
import { CheckCircle2, AlertCircle, Info } from 'lucide-react'

export default function Toasts() {
  const { toasts } = useStore()
  return (
    <div className="fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 space-y-2 max-md:bottom-4 max-md:w-[92%]">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cx(
            'toast-in flex items-center gap-2.5 border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur',
            t.kind === 'ok' && 'border-zred/40 bg-zred text-white',
            t.kind === 'warn' && 'border-red-400/30 bg-red-500/90 text-white',
            t.kind === 'info' && 'border-line bg-panel text-white',
          )}
        >
          {t.kind === 'ok' && <CheckCircle2 size={16} />}
          {t.kind === 'warn' && <AlertCircle size={16} />}
          {t.kind === 'info' && <Info size={16} />}
          {t.msg}
        </div>
      ))}
    </div>
  )
}
