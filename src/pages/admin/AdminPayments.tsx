import {  useState  } from 'react'
import { CreditCard, Banknote, Smartphone, Info, Save, RotateCcw } from 'lucide-react'
import { useStore } from '../../lib/store'
import { cx } from '../../lib/utils'
import { PageHead, Toggle } from './ui'

export default function AdminPayments() {
  const { settings, updateSettings, toast, addLog } = useStore()
  const [form, setForm] = useState({
    codEnabled: settings.codEnabled, bkashEnabled: settings.bkashEnabled,
    nagadEnabled: settings.nagadEnabled, cardEnabled: settings.cardEnabled,
  })
  const dirty = JSON.stringify(form) !== JSON.stringify({
    codEnabled: settings.codEnabled, bkashEnabled: settings.bkashEnabled,
    nagadEnabled: settings.nagadEnabled, cardEnabled: settings.cardEnabled,
  })

  const save = () => {
    updateSettings(form)
    addLog('payments.update', `COD:${form.codEnabled} bKash:${form.bkashEnabled} Nagad:${form.nagadEnabled} Card:${form.cardEnabled}`)
    toast('Payment methods saved — checkout options updated')
  }

  const METHODS = [
    { key: 'codEnabled' as const, icon: Banknote, name: 'Cash on Delivery', desc: 'Customer pays the courier on arrival. Most popular in BD.', env: 'Demo sandbox' },
    { key: 'bkashEnabled' as const, icon: Smartphone, name: 'bKash', desc: 'Mobile wallet checkout. Merchant: 01700-000000 (demo).', env: 'Demo sandbox' },
    { key: 'nagadEnabled' as const, icon: Smartphone, name: 'Nagad', desc: 'Mobile wallet checkout (demo integration).', env: 'Demo sandbox' },
    { key: 'cardEnabled' as const, icon: CreditCard, name: 'Card — VISA / Mastercard', desc: 'Hosted card form. No real charge is ever made.', env: 'Demo sandbox' },
  ]

  return (
    <div className="space-y-8">
      <PageHead
        title="Payment Settings"
        sub="Toggle the methods offered in the storefront checkout."
        action={
          <div className="flex gap-2">
            <button onClick={() => setForm({ codEnabled: settings.codEnabled, bkashEnabled: settings.bkashEnabled, nagadEnabled: settings.nagadEnabled, cardEnabled: settings.cardEnabled })} disabled={!dirty} className="btn btn-dark !py-2.5"><RotateCcw size={14} /> Discard</button>
            <button onClick={save} disabled={!dirty} className="btn btn-red !py-2.5"><Save size={14} /> Save methods</button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {METHODS.map((m) => (
          <div key={m.key} className={cx('card flex items-start justify-between gap-4 p-5 transition-all', form[m.key] && 'border-zred/40')}>
            <div className="flex gap-4">
              <span className={cx('grid h-11 w-11 shrink-0 place-items-center', form[m.key] ? 'bg-zred text-white' : 'bg-panel2 text-neutral-400')}><m.icon size={19} /></span>
              <div>
                <div className="font-cond font-bold uppercase tracking-wider">{m.name}</div>
                <p className="mt-1 text-sm text-neutral-400">{m.desc}</p>
                <span className="chip mt-2.5 bg-white/5 text-neutral-400">{m.env}</span>
              </div>
            </div>
            <Toggle checked={form[m.key]} onChange={(v) => setForm({ ...form, [m.key]: v })} />
          </div>
        ))}
      </div>

      <div className="card flex items-start gap-3 p-5">
        <Info size={17} className="mt-0.5 shrink-0 text-zred" />
        <div className="text-sm text-neutral-400">
          <b className="text-white">Demonstration notice:</b> this prototype never processes real payments. Method toggles only change what customers see during the demo checkout flow — no gateway credentials exist and no money moves.
        </div>
      </div>
    </div>
  )
}
