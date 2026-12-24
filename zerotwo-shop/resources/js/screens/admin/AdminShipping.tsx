import {  useState  } from 'react'
import { Save, Truck, RotateCcw } from 'lucide-react'
import { useStore } from '../../lib/store'
import { bdt } from '../../lib/utils'
import { PageHead, TH, TD, TableWrap } from './ui'
import { SHIP_ZONES } from '../../lib/data'

export default function AdminShipping() {
  const { settings, updateSettings, toast, addLog } = useStore()
  const [flat, setFlat] = useState({ dhaka: settings.shipDhaka, outside: settings.shipOutside, free: settings.freeShipOver })
  const dirty = flat.dhaka !== settings.shipDhaka || flat.outside !== settings.shipOutside || flat.free !== settings.freeShipOver

  const save = () => {
    updateSettings({ shipDhaka: flat.dhaka, shipOutside: flat.outside, freeShipOver: flat.free })
    addLog('shipping.update', `Dhaka ৳${flat.dhaka}, outside ৳${flat.outside}, free over ৳${flat.free}`)
    toast('Shipping rates saved — checkout updated')
  }

  return (
    <div className="space-y-8">
      <PageHead
        title="Shipping Settings"
        sub="Flat rates used by checkout, plus the demo zone matrix shown on the storefront."
        action={
          <div className="flex gap-2">
            <button onClick={() => setFlat({ dhaka: settings.shipDhaka, outside: settings.shipOutside, free: settings.freeShipOver })} disabled={!dirty} className="btn btn-dark !py-2.5"><RotateCcw size={14} /> Discard</button>
            <button onClick={save} disabled={!dirty} className="btn btn-red !py-2.5"><Save size={14} /> Save rates</button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['dhaka', 'Inside Dhaka (৳)', 'Applied for city/zone = Inside Dhaka at checkout.'],
          ['outside', 'Outside Dhaka (৳)', 'Applied for all other zones.'],
          ['free', 'Free shipping over (৳)', 'Orders above this subtotal ship free.'],
        ].map(([key, label, desc]) => (
          <div key={key} className="card p-5">
            <label className="font-cond text-sm font-semibold uppercase tracking-wider">{label}</label>
            <p className="mt-1 text-xs text-neutral-500">{desc}</p>
            <div className="mt-4 flex items-center gap-2">
              <span className="num-font text-xl text-zred">৳</span>
              <input type="number" min={0} value={flat[key as keyof typeof flat]}
                onChange={(e) => setFlat({ ...flat, [key]: Math.max(0, Number(e.target.value)) })}
                className="field !py-2.5 num-font" />
            </div>
          </div>
        ))}
      </div>

      <div>
        <h2 className="font-display text-xl flex items-center gap-2"><Truck size={18} className="text-zred" /> ZONE MATRIX (STOREFRONT DISPLAY)</h2>
        <div className="mt-4">
          <TableWrap>
            <thead>
              <tr className="border-b border-line"><TH>Zone</TH><TH>Coverage</TH><TH>Fee</TH><TH>Time</TH><TH>Courier</TH></tr>
            </thead>
            <tbody>
              {SHIP_ZONES.map((z) => (
                <tr key={z.zone} className="border-b border-line/50 hover:bg-panel/50">
                  <TD className="font-cond font-semibold uppercase tracking-wide text-white">{z.zone}</TD>
                  <TD className="text-neutral-400">{z.areas}</TD>
                  <TD className="num-font">{bdt(z.fee)}</TD>
                  <TD>{z.time}</TD>
                  <TD className="text-neutral-400">{z.courier}</TD>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        </div>
      </div>
    </div>
  )
}
