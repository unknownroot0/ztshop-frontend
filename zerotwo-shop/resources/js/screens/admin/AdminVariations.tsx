import {  useState  } from 'react'
import { Save, RotateCcw, Info } from 'lucide-react'
import { useStore } from '../../lib/store'
import { bdt, cx } from '../../lib/utils'
import ProductVisual from '../../components/ProductVisual'
import { PageHead, TH, TD, TableWrap } from './ui'

export default function AdminVariations() {
  const { settings, updateSettings, products, toast, addLog } = useStore()
  const [form, setForm] = useState({ ...settings })
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))
  const dirty = JSON.stringify(form) !== JSON.stringify(settings)

  const save = () => {
    const PRICE_FIELDS: [keyof typeof form, string][] = [
      ['surchargeXXL', 'XXL surcharge (৳)'], ['surchargeXXXL', 'XXXL surcharge (৳)'],
      ['playerUpcharge', 'Player version upcharge (৳)'], ['customNameFee', 'Custom name fee (৳)'],
      ['customNumberFee', 'Custom number fee (৳)'],
    ]
    const changes = PRICE_FIELDS
      .filter(([k]) => form[k] !== settings[k])
      .map(([k, label]) => ({ field: label, from: settings[k] as number, to: form[k] as number }))
    updateSettings(form)
    addLog('settings.update', `XXL surcharge ৳${form.surchargeXXL}, XXXL surcharge ৳${form.surchargeXXXL}`, {
      target: 'Size pricing',
      severity: changes.some((c) => (c.to as number) > (c.from as number)) ? 'warning' : 'info',
      changes,
    })
    toast('Size pricing saved — storefront prices updated live')
  }

  const sampleJerseys = products.filter((p) => p.isJersey).slice(0, 4)
  const priceFor = (p: { discountPct?: number }, base: number, size: string) => {
    let v = size === 'XXL' ? base + form.surchargeXXL : size === 'XXXL' ? base + form.surchargeXXXL : base
    if (p.discountPct && p.discountPct > 0) v = Math.round(v * (1 - p.discountPct / 100))
    return v
  }

  return (
    <div className="space-y-8">
      <PageHead
        title="Product Variations & Size Pricing"
        sub="Configure the surcharge applied to oversize jerseys and version/print fees."
        action={
          <div className="flex gap-2">
            <button onClick={() => setForm({ ...settings })} disabled={!dirty} className="btn btn-dark !py-2.5"><RotateCcw size={14} /> Discard</button>
            <button onClick={save} disabled={!dirty} className="btn btn-red !py-2.5"><Save size={14} /> Save pricing</button>
          </div>
        }
      />

      {/* surcharge config */}
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-display text-lg">SIZE SURCHARGES</h2>
          <p className="mt-1 text-sm text-neutral-400">Applies to every jersey (football & cricket) at checkout and on product pages.</p>
          <div className="mt-5 space-y-5">
            {[
              ['surchargeXXL', 'XXL surcharge (default ৳500)'],
              ['surchargeXXXL', 'XXXL surcharge (default ৳500)'],
              ['playerUpcharge', 'Player version upcharge (default ৳900)'],
              ['customNameFee', 'Custom name print fee'],
              ['customNumberFee', 'Custom number print fee'],
            ].map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-6">
                <label className="text-sm text-neutral-300">{label}</label>
                <div className="flex items-center gap-2">
                  <span className="num-font text-lg text-zred">৳</span>
                  <input
                    type="number" min={0} value={form[key as keyof typeof form] as number}
                    onChange={(e) => set({ [key]: Math.max(0, Number(e.target.value)) } as any)}
                    className="field !w-28 !py-2 text-right num-font"
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 flex items-start gap-2 border border-dashed border-zred/40 bg-zred/5 p-3 text-xs text-neutral-400">
            <Info size={14} className="mt-0.5 shrink-0 text-zred" />
            Changing the surcharge instantly updates every S–XXXL price pill, cart line and checkout total across the storefront.
          </p>
        </div>

        {/* live price matrix */}
        <div className="card p-6">
          <h2 className="font-display text-lg">LIVE PRICE MATRIX</h2>
          <p className="mt-1 text-sm text-neutral-400">Base price + surcharge preview — per-product sale discounts included.</p>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left">
                  {['Kit', ...['S', 'M', 'L', 'XL', 'XXL', 'XXXL']].map((h) => (
                    <th key={h} className="px-3 py-2.5 font-cond text-[11px] font-semibold uppercase tracking-widest text-neutral-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sampleJerseys.map((p) => (
                  <tr key={p.id} className="border-b border-line/50">
                    <td className="py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="h-10 w-8 shrink-0 overflow-hidden border border-line"><ProductVisual product={p} className="h-full w-full" /></span>
                        <span className="max-w-36 truncate font-cond text-xs font-semibold uppercase tracking-wide">{p.team}</span>
                      </div>
                    </td>
                    {['S', 'M', 'L', 'XL', 'XXL', 'XXXL'].map((s) => (
                      <td key={s} className={cx('px-3 py-2.5 num-font', (s === 'XXL' || s === 'XXXL') && 'text-zred')}>
                        {bdt(priceFor(p, p.basePrice, s))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* rule explanation */}
      <div>
        <h2 className="font-display text-xl">PRICING RULE ENGINE</h2>
        <div className="mt-4">
          <TableWrap>
            <thead><tr className="border-b border-line"><TH>Rule</TH><TH>Trigger</TH><TH>Effect</TH><TH>Applies to</TH></tr></thead>
            <tbody>
              {[
                ['Base price', 'Any jersey', '৳1,290 (per-product configurable)', 'All football & cricket jerseys'],
                ['XXL surcharge', 'Customer selects XXL', `+${bdt(form.surchargeXXL)} added instantly`, 'Football & cricket jerseys'],
                ['XXXL surcharge', 'Customer selects XXXL', `+${bdt(form.surchargeXXXL)} added instantly`, 'Football & cricket jerseys'],
                ['Player version', 'Version = Player', `+${bdt(form.playerUpcharge)} athletic cut & bonded badges`, 'All jerseys'],
                ['Name print', 'Custom name entered', `+${bdt(form.customNameFee)} per unit`, 'All jerseys'],
                ['Number print', 'Custom number entered', `+${bdt(form.customNumberFee)} per unit`, 'All jerseys'],
                ['Product sale', 'Product has a discount %', '−% off the final unit price (retro kits −15% / −20% seeded)', 'Products with an active discount'],
              ].map((r, i) => (
                <tr key={i} className="border-b border-line/50 hover:bg-panel/50">
                  <TD className="font-cond font-semibold uppercase tracking-wide text-white">{r[0]}</TD>
                  <TD>{r[1]}</TD>
                  <TD className="text-zred">{r[2]}</TD>
                  <TD className="text-neutral-400">{r[3]}</TD>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        </div>
      </div>
    </div>
  )
}
