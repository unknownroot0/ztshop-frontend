import {  useState  } from 'react'
import { CreditCard, Banknote, Smartphone, Info, Save, RotateCcw } from 'lucide-react'
import { useStore } from '../../lib/store'
import { cx } from '../../lib/utils'
import { PageHead, Toggle, Field } from './ui'

export default function AdminPayments() {
  const { settings, updateSettings, toast, addLog } = useStore()
  const [form, setForm] = useState({
    codEnabled: settings.codEnabled, bkashEnabled: settings.bkashEnabled,
    nagadEnabled: settings.nagadEnabled, cardEnabled: settings.cardEnabled,
    bkashMerchant: settings.bkashMerchant,
    paymentNotes: { ...settings.paymentNotes },
  })
  const current = {
    codEnabled: settings.codEnabled, bkashEnabled: settings.bkashEnabled,
    nagadEnabled: settings.nagadEnabled, cardEnabled: settings.cardEnabled,
    bkashMerchant: settings.bkashMerchant,
    paymentNotes: settings.paymentNotes,
  }
  const dirty = JSON.stringify(form) !== JSON.stringify(current)

  const save = () => {
    const METHOD_KEYS: [keyof typeof form, string][] = [
      ['codEnabled', 'Cash on delivery'], ['bkashEnabled', 'bKash'], ['nagadEnabled', 'Nagad'], ['cardEnabled', 'Card'],
    ]
    const changes = METHOD_KEYS
      .filter(([k]) => form[k] !== settings[k])
      .map(([k, label]) => ({ field: label, from: settings[k] ? 'On' : 'Off', to: form[k] ? 'On' : 'Off' }))
    if (form.bkashMerchant !== settings.bkashMerchant) {
      changes.push({ field: 'bKash merchant', from: settings.bkashMerchant, to: form.bkashMerchant })
    }
    updateSettings(form)
    addLog('payments.update', `COD:${form.codEnabled} bKash:${form.bkashEnabled} Nagad:${form.nagadEnabled} Card:${form.cardEnabled} — instructions updated`, {
      target: 'Payment methods',
      severity: changes.some((c) => c.to === 'Off') ? 'warning' : 'info',
      changes,
    })
    toast('Payment methods saved — checkout options updated')
  }

  const METHODS = [
    { key: 'codEnabled' as const, icon: Banknote, name: 'Cash on Delivery', desc: 'Customer pays the courier on arrival. Most popular in BD.', env: 'Demo sandbox', noteKey: 'cod' as const, noteLabel: 'Checkout instruction' },
    { key: 'bkashEnabled' as const, icon: Smartphone, name: 'bKash', desc: 'Mobile wallet checkout with merchant number (demo).', env: 'Demo sandbox', noteKey: 'bkash' as const, noteLabel: 'Checkout instruction' },
    { key: 'nagadEnabled' as const, icon: Smartphone, name: 'Nagad', desc: 'Mobile wallet checkout (demo integration).', env: 'Demo sandbox', noteKey: 'nagad' as const, noteLabel: 'Checkout instruction' },
    { key: 'cardEnabled' as const, icon: CreditCard, name: 'Card — VISA / Mastercard', desc: 'Hosted card form. No real charge is ever made.', env: 'Demo sandbox', noteKey: 'card' as const, noteLabel: 'Checkout instruction' },
  ]

  return (
    <div className="space-y-8">
      <PageHead
        title="Payment Settings"
        sub="Toggle the methods offered in the storefront checkout and edit the instructions shown under each."
        action={
          <div className="flex gap-2">
            <button onClick={() => setForm({ ...current, paymentNotes: { ...current.paymentNotes } })} disabled={!dirty} className="btn btn-dark !py-2.5"><RotateCcw size={14} /> Discard</button>
            <button onClick={save} disabled={!dirty} className="btn btn-red !py-2.5"><Save size={14} /> Save methods</button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {METHODS.map((m) => (
          <div key={m.key} className={cx('card p-5 transition-all', form[m.key] ? 'border-zred/40' : 'opacity-90')}>
            <div className="flex items-start justify-between gap-4">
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
            <div className="mt-4 border-t border-line pt-4">
              <Field label={m.noteLabel} hint="customers see this text under the method at checkout">
                <textarea
                  value={form.paymentNotes[m.noteKey]}
                  onChange={(e) => setForm({ ...form, paymentNotes: { ...form.paymentNotes, [m.noteKey]: e.target.value } })}
                  rows={2}
                  className="field resize-none text-xs"
                />
              </Field>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-5">
        <h3 className="font-display text-lg">BKASH MERCHANT NUMBER</h3>
        <p className="mt-1 text-sm text-neutral-400">Displayed at checkout next to the bKash wallet field.</p>
        <input
          value={form.bkashMerchant}
          onChange={(e) => setForm({ ...form, bkashMerchant: e.target.value })}
          className="field mt-3 max-w-xs num-font"
          placeholder="01700-000000"
        />
      </div>

      <div className="card flex items-start gap-3 p-5">
        <Info size={17} className="mt-0.5 shrink-0 text-zred" />
        <div className="text-sm text-neutral-400">
          <b className="text-white">Demonstration notice:</b> this prototype never processes real payments. Method toggles and instructions only change what customers see during the demo checkout flow — no gateway credentials exist and no money moves.
        </div>
      </div>
    </div>
  )
}
