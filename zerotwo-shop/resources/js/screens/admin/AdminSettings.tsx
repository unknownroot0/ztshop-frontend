import {  useState  } from 'react'
import { Save, RotateCcw, Store, Phone, Mail, PackageX } from 'lucide-react'
import { useStore } from '../../lib/store'
import { PageHead } from './ui'

const SETTING_LABELS: Record<string, string> = {
  storeName: 'Store name', supportPhone: 'Support phone',
  supportEmail: 'Support email', lowStockThreshold: 'Low stock threshold',
}

export default function AdminSettings() {
  const { settings, updateSettings, toast, addLog } = useStore()
  const [form, setForm] = useState({
    storeName: settings.storeName, supportPhone: settings.supportPhone,
    supportEmail: settings.supportEmail, lowStockThreshold: settings.lowStockThreshold,
  })
  const dirty = form.storeName !== settings.storeName || form.supportPhone !== settings.supportPhone
    || form.supportEmail !== settings.supportEmail || form.lowStockThreshold !== settings.lowStockThreshold

  const save = () => {
    const changes = Object.keys(SETTING_LABELS)
      .filter((k) => form[k as keyof typeof form] !== settings[k as keyof typeof settings])
      .map((k) => ({ field: SETTING_LABELS[k], from: settings[k as keyof typeof settings] as string | number, to: form[k as keyof typeof form] as string | number }))
    updateSettings(form)
    addLog('store.update', `Store settings saved (low stock = ${form.lowStockThreshold})`, { target: 'Store settings', severity: 'info', changes })
    toast('Store settings saved')
  }

  const FIELDS = [
    { key: 'storeName' as const, icon: Store, label: 'Store name', placeholder: 'ZERO TWO SHOP' },
    { key: 'supportPhone' as const, icon: Phone, label: 'Support hotline', placeholder: '+880 1700-000000' },
    { key: 'supportEmail' as const, icon: Mail, label: 'Support email', placeholder: 'support@zerotwoshop.com' },
  ]

  return (
    <div className="space-y-8">
      <PageHead
        title="Store Settings"
        sub="General storefront configuration."
        action={
          <div className="flex gap-2">
            <button onClick={() => setForm({ storeName: settings.storeName, supportPhone: settings.supportPhone, supportEmail: settings.supportEmail, lowStockThreshold: settings.lowStockThreshold })} disabled={!dirty} className="btn btn-dark !py-2.5"><RotateCcw size={14} /> Discard</button>
            <button onClick={save} disabled={!dirty} className="btn btn-red !py-2.5"><Save size={14} /> Save settings</button>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-display text-lg">GENERAL</h2>
          <div className="mt-5 space-y-4">
            {FIELDS.map((f) => (
              <div key={f.key}>
                <label className="mb-1.5 flex items-center gap-2 text-xs text-neutral-500"><f.icon size={13} className="text-zred" /> {f.label}</label>
                <input value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} placeholder={f.placeholder} className="field" />
              </div>
            ))}
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs text-neutral-500"><PackageX size={13} className="text-zred" /> Low-stock alert threshold (units)</label>
              <input type="number" min={1} value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: Math.max(1, Number(e.target.value)) })} className="field !w-32 num-font" />
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display text-lg">STOREFRONT INFO</h2>
          <dl className="mt-5 space-y-3 text-sm">
            {[
              ['Currency', 'Bangladeshi Taka (৳ BDT)'],
              ['Country', 'Bangladesh (nationwide delivery)'],
              ['Languages', 'English · বাংলা (planned)'],
              ['Timezone', 'Asia/Dhaka (GMT+6)'],
              ['Platform', 'Laravel 12 · Inertia · React 19'],
              ['Data storage', 'Database (catalog, orders, checkout) — configured via .env'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-line/50 pb-3">
                <dt className="text-neutral-500">{k}</dt>
                <dd className="text-neutral-200">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  )
}
