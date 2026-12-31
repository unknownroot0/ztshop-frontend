import { useState } from 'react'
import { Banknote, Smartphone, CreditCard, Info, Save, RotateCcw, Clock } from 'lucide-react'
import { useStore } from '../../lib/store'
import { cx } from '../../lib/utils'
import { PageHead, Toggle, Field } from './ui'

/* Phase 5 — Cash on Delivery is the only live method; bKash / Nagad / card
   return when their gateway integrations ship. Their toggles and checkout
   fields were removed with the demo checkout flow. */
const GATEWAY_QUEUE = [
  { icon: Smartphone, name: 'bKash', desc: 'Merchant-wallet checkout via the bKash payment gateway.' },
  { icon: Smartphone, name: 'Nagad', desc: 'Mobile-wallet checkout via the Nagad gateway.' },
  { icon: CreditCard, name: 'Card — VISA / Mastercard', desc: 'Hosted card form through a PCI-compliant gateway.' },
]

export default function AdminPayments() {
  const { settings, updateSettings, toast, addLog } = useStore()
  const [form, setForm] = useState({
    codEnabled: settings.codEnabled,
    paymentNotes: { ...settings.paymentNotes },
  })
  const current = {
    codEnabled: settings.codEnabled,
    paymentNotes: settings.paymentNotes,
  }
  const dirty = JSON.stringify(form) !== JSON.stringify(current)

  const save = () => {
    const changes = form.codEnabled !== settings.codEnabled
      ? [{ field: 'Cash on delivery', from: settings.codEnabled ? 'On' : 'Off', to: form.codEnabled ? 'On' : 'Off' }]
      : []
    if (form.paymentNotes.cod !== settings.paymentNotes.cod) {
      changes.push({ field: 'COD checkout instruction', from: '', to: '' })
    }
    updateSettings(form)
    addLog('payments.update', `COD ${form.codEnabled ? 'enabled' : 'disabled'} — checkout instruction updated`, {
      target: 'Payment methods',
      severity: changes.some((c) => c.to === 'Off') ? 'warning' : 'info',
      changes,
    })
    toast('Payment methods saved — checkout updated')
  }

  return (
    <div className="space-y-8">
      <PageHead
        title="Payment Settings"
        sub="Cash on Delivery is the live method — its availability and checkout instruction are managed here."
        action={
          <div className="flex gap-2">
            <button onClick={() => setForm({ ...current, paymentNotes: { ...current.paymentNotes } })} disabled={!dirty} className="btn btn-dark !py-2.5"><RotateCcw size={14} /> Discard</button>
            <button onClick={save} disabled={!dirty} className="btn btn-red !py-2.5"><Save size={14} /> Save methods</button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={cx('card p-5 transition-all', form.codEnabled ? 'border-zred/40' : 'opacity-90')}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex gap-4">
              <span className={cx('grid h-11 w-11 shrink-0 place-items-center', form.codEnabled ? 'bg-zred text-white' : 'bg-panel2 text-neutral-400')}><Banknote size={19} /></span>
              <div>
                <div className="font-cond font-bold uppercase tracking-wider">Cash on Delivery</div>
                <p className="mt-1 text-sm text-neutral-400">Customer pays the courier on arrival. Most popular in BD.</p>
                <span className="chip mt-2.5 bg-emerald-500/15 text-emerald-400">Live</span>
              </div>
            </div>
            <Toggle checked={form.codEnabled} onChange={(v) => setForm({ ...form, codEnabled: v })} />
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <Field label="Checkout instruction" hint="customers see this text under the method at checkout">
              <textarea
                value={form.paymentNotes.cod}
                onChange={(e) => setForm({ ...form, paymentNotes: { ...form.paymentNotes, cod: e.target.value } })}
                rows={2}
                className="field resize-none text-xs"
              />
            </Field>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2">
            <Clock size={15} className="text-neutral-500" />
            <h3 className="font-cond font-bold uppercase tracking-wider text-neutral-300">Not integrated yet</h3>
          </div>
          <p className="mt-2 text-sm text-neutral-400">
            These methods appear at checkout once their gateway integration ships — until then
            they are hidden from customers.
          </p>
          <ul className="mt-4 space-y-3">
            {GATEWAY_QUEUE.map((m) => (
              <li key={m.name} className="flex items-start gap-3 border border-line bg-panel/40 p-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center bg-panel2 text-neutral-500"><m.icon size={16} /></span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 font-cond text-sm font-semibold uppercase tracking-wide text-neutral-300">
                    {m.name}
                    <span className="chip bg-white/5 text-[9px] text-neutral-500">gateway pending</span>
                  </span>
                  <span className="mt-0.5 block text-xs text-neutral-500">{m.desc}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card flex items-start gap-3 p-5">
        <Info size={17} className="mt-0.5 shrink-0 text-zred" />
        <div className="text-sm text-neutral-400">
          <b className="text-white">Online payments:</b> no gateway is configured in this build. Disabling
          Cash on Delivery leaves checkout without a payment method — orders cannot be placed.
        </div>
      </div>
    </div>
  )
}
