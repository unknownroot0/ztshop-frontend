import { useMemo, useState } from 'react'
import { Save, RotateCcw, Search, Plus, Trash2, Info } from 'lucide-react'
import { useStore } from '../../lib/store'
import { cx } from '../../lib/utils'
import { PageHead, TH, TD, TableWrap, Toggle, ConfirmDialog, EmptyState, EmptyRow } from './ui'
import { SEED_LIMITS } from '../../lib/data'
import type { PurchaseLimitsConfig, ProductLimit, CustomerLimitOverride, CustomerGroup, LogChange } from '../../lib/types'

const GROUPS: { id: CustomerGroup; label: string; desc: string }[] = [
  { id: 'retail', label: 'Retail', desc: 'Everyday shoppers — default segment.' },
  { id: 'wholesale', label: 'Wholesale', desc: 'Bulk & reseller buyers — higher caps.' },
  { id: 'vip', label: 'VIP', desc: 'Loyalty tier — premium caps.' },
]

const PRODUCT_LIMIT_DEFAULT: ProductLimit = { min: 1, maxPerOrder: null, maxPerCustomer: null, allowMultiple: true, enabled: true }

/** Numeric input that maps '' ↔ null (unlimited). */
function NullNumber({ value, onChange, min = 0, placeholder = '∞', className }: {
  value: number | null
  onChange: (v: number | null) => void
  min?: number
  placeholder?: string
  className?: string
}) {
  return (
    <input
      type="number"
      min={min}
      value={value ?? ''}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value === '' ? null : Math.max(min, Number(e.target.value)))}
      className={cx('field !py-1.5 text-center num-font !w-24', className)}
    />
  )
}

export default function AdminLimits() {
  const {
    limits, updateLimits, resetLimits,
    productLimits, setProductLimit,
    customerLimits, setCustomerLimit,
    products, users, updateUser, toast, addLog,
  } = useStore()

  const [form, setForm] = useState<PurchaseLimitsConfig>(() => JSON.parse(JSON.stringify(limits)))
  const dirty = JSON.stringify(form) !== JSON.stringify(limits)
  const [pq, setPq] = useState('')
  const [cq, setCq] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)

  const set = (patch: Partial<PurchaseLimitsConfig>) => setForm((f) => ({ ...f, ...patch }))
  const setGroup = (g: CustomerGroup, patch: Partial<PurchaseLimitsConfig['groupLimits'][CustomerGroup]>) =>
    setForm((f) => ({ ...f, groupLimits: { ...f.groupLimits, [g]: { ...f.groupLimits[g], ...patch } } }))

  const discard = () => setForm(JSON.parse(JSON.stringify(limits)))

  const save = () => {
    const fmt = (v: number | null) => (v == null ? '∞' : String(v))
    const changes: LogChange[] = []
    if (form.enabled !== limits.enabled) changes.push({ field: 'Limits enforced', from: limits.enabled ? 'On' : 'Off', to: form.enabled ? 'On' : 'Off' })
    if (form.appliesTo !== limits.appliesTo) changes.push({ field: 'Applies to', from: limits.appliesTo, to: form.appliesTo })
    if (form.maxDistinctProducts !== limits.maxDistinctProducts) changes.push({ field: 'Max distinct products', from: fmt(limits.maxDistinctProducts), to: fmt(form.maxDistinctProducts) })
    if (form.maxTotalUnits !== limits.maxTotalUnits) changes.push({ field: 'Max total units', from: fmt(limits.maxTotalUnits), to: fmt(form.maxTotalUnits) })
    if (form.maxCartValue !== limits.maxCartValue) changes.push({ field: 'Max cart value (৳)', from: fmt(limits.maxCartValue), to: fmt(form.maxCartValue) })
    if (form.minCartQty !== limits.minCartQty) changes.push({ field: 'Min cart qty', from: fmt(limits.minCartQty), to: fmt(form.minCartQty) })
    if (form.guestCheckoutEnabled !== limits.guestCheckoutEnabled) changes.push({ field: 'Guest checkout', from: limits.guestCheckoutEnabled ? 'On' : 'Off', to: form.guestCheckoutEnabled ? 'On' : 'Off' })
    if (form.guestMaxCartValue !== limits.guestMaxCartValue) changes.push({ field: 'Guest max cart value (৳)', from: fmt(limits.guestMaxCartValue), to: fmt(form.guestMaxCartValue) })
    updateLimits(form)
    addLog('limits.update', `Global cart limits saved (max ${form.maxDistinctProducts ?? '∞'} products · max ${form.maxTotalUnits ?? '∞'} units · applies to ${form.appliesTo})`, {
      target: 'Global cart limits',
      severity: 'warning',
      changes,
    })
    toast('Limits saved — configuration is live for the storefront')
  }

  const doReset = () => {
    resetLimits()
    setForm(JSON.parse(JSON.stringify(SEED_LIMITS)))
    setConfirmReset(false)
    toast('Limits restored to demo defaults')
  }

  /* ---------------- product-specific limits (§25.2) ---------------- */
  const pList = useMemo(() => {
    const s = pq.toLowerCase()
    return products.filter((p) => !s || (p.name + p.team + p.type).toLowerCase().includes(s))
  }, [products, pq])

  const addProductLimit = (productId: string) => {
    const p = products.find((x) => x.id === productId)
    setProductLimit(productId, { ...PRODUCT_LIMIT_DEFAULT })
    addLog('limits.product', `Per-product quantity limits enabled for ${p?.name ?? productId}`, { target: p?.name ?? productId, severity: 'warning', meta: { minQty: PRODUCT_LIMIT_DEFAULT.min } })
    toast(`Product limits added for ${p?.name ?? 'product'}`)
  }

  const removeProductLimit = (productId: string) => {
    const p = products.find((x) => x.id === productId)
    setProductLimit(productId, null)
    addLog('limits.product', `Per-product limits removed for ${p?.name ?? productId} — global defaults apply again`, { target: p?.name ?? productId, severity: 'info' })
    toast(`${p?.name ?? 'Product'} now follows global defaults`)
  }

  /* ---------------- customer-specific limits (§25.3) ---------------- */
  const cList = useMemo(() => {
    const s = cq.toLowerCase()
    return users.filter((u) => u.role !== 'admin' && (!s || (u.name + u.email).toLowerCase().includes(s)))
  }, [users, cq])

  const addCustomerLimit = (id: string, name: string) => {
    const o: CustomerLimitOverride = { enabled: true, maxTotalUnits: null, maxCartValue: null }
    setCustomerLimit(id, o)
    addLog('limits.customer', `Purchase limit override added for ${name}`, { target: name, severity: 'warning' })
    toast(`Limit override added for ${name}`)
  }

  const removeCustomerLimit = (id: string, name: string) => {
    setCustomerLimit(id, null)
    addLog('limits.customer', `Purchase limit override removed for ${name}`, { target: name, severity: 'info' })
    toast(`${name} now follows group/global limits`)
  }

  const setGroupOf = (id: string, name: string, group: CustomerGroup) => {
    const before = users.find((u) => u.id === id)?.group
    updateUser(id, { group })
    addLog('customer.group', `${name} moved to ${group} segment`, {
      target: name,
      severity: 'info',
      changes: [{ field: 'Segment', from: before ?? 'retail', to: group }],
    })
    toast(`${name} → ${group}`)
  }

  const overrideCount = Object.keys(productLimits).length
  const customerOverrideCount = Object.keys(customerLimits).length

  return (
    <div className="space-y-8">
      <PageHead
        title="Cart & Purchase Limits"
        sub="Control how many products customers can add to their cart and how many units of each product they can purchase."
        action={
          <div className="flex flex-wrap gap-2">
            <button onClick={discard} disabled={!dirty} className="btn btn-dark !py-2.5"><RotateCcw size={14} /> Discard</button>
            <button onClick={save} disabled={!dirty} className="btn btn-red !py-2.5"><Save size={14} /> Save global limits</button>
            <button onClick={() => setConfirmReset(true)} className="btn btn-ghost !py-2.5 text-xs">Reset to defaults</button>
          </div>
        }
      />

      {/* -------- global cart limits (§25.1) + guest & groups (§25.3) -------- */}
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg">GLOBAL CART LIMITS</h2>
            <Toggle checked={form.enabled} onChange={(v) => set({ enabled: v })} label={form.enabled ? 'On' : 'Off'} />
          </div>
          <p className="mt-1 text-sm text-neutral-400">The default configuration — product and customer rules override it.</p>

          <div className="mt-5">
            <span className="mb-1.5 block text-xs text-neutral-500">Limits apply to</span>
            <div className="flex border border-line">
              {(['guests', 'customers', 'both'] as const).map((t) => (
                <button key={t} onClick={() => set({ appliesTo: t })}
                  className={cx('flex-1 px-4 py-2.5 font-cond text-xs font-semibold uppercase tracking-widest', form.appliesTo === t ? 'bg-zred text-white' : 'text-neutral-400 hover:text-white')}>
                  {t === 'guests' ? 'Guests' : t === 'customers' ? 'Registered' : 'Both'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4">
            {([
              ['maxDistinctProducts', 'Max different products / cart'],
              ['maxTotalUnits', 'Max total units / cart'],
              ['maxCartValue', 'Max cart value (৳)'],
              ['minCartQty', 'Min total units / cart'],
            ] as const).map(([key, label]) => (
              <div key={key}>
                <span className="mb-1.5 block text-xs text-neutral-500">{label}</span>
                <NullNumber
                  value={form[key]}
                  min={key === 'minCartQty' ? 1 : 0}
                  onChange={(v) => set({ [key]: v } as Partial<PurchaseLimitsConfig>)}
                />
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-neutral-500">Leave a max field empty for unlimited. Min total units <b className="text-neutral-300">requires</b> the customer to add at least that many units before checkout.</p>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg">GUEST CHECKOUT RESTRICTIONS</h2>
              <Toggle checked={form.guestCheckoutEnabled} onChange={(v) => set({ guestCheckoutEnabled: v })} label={form.guestCheckoutEnabled ? 'Allowed' : 'Blocked'} />
            </div>
            <div className="mt-4">
              <span className="mb-1.5 block text-xs text-neutral-500">Max guest cart value (৳)</span>
              <NullNumber value={form.guestMaxCartValue} onChange={(v) => set({ guestMaxCartValue: v })} />
            </div>
          </div>

          <div className="card p-6">
            <h2 className="font-display text-lg">CUSTOMER-GROUP RESTRICTIONS</h2>
            <p className="mt-1 text-sm text-neutral-400">Group caps override global limits; individual customers can override both below.</p>
            <div className="mt-4 space-y-3">
              {GROUPS.map((g) => (
                <div key={g.id} className="flex flex-wrap items-center gap-3 border border-line bg-panel/40 px-4 py-3">
                  <div className="min-w-36 flex-1">
                    <span className="chip bg-zred/15 text-zred">{g.label}</span>
                    <p className="mt-1.5 text-xs text-neutral-500">{g.desc}</p>
                  </div>
                  <div>
                    <span className="mb-1 block text-[10px] uppercase tracking-widest text-neutral-500">Max units</span>
                    <NullNumber value={form.groupLimits[g.id].maxTotalUnits} onChange={(v) => setGroup(g.id, { maxTotalUnits: v })} />
                  </div>
                  <div>
                    <span className="mb-1 block text-[10px] uppercase tracking-widest text-neutral-500">Max value (৳)</span>
                    <NullNumber value={form.groupLimits[g.id].maxCartValue} onChange={(v) => setGroup(g.id, { maxCartValue: v })} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* -------- product-specific limits (§25.2) -------- */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="h-display text-2xl">Product-Specific Quantity Limits</h2>
            <p className="mt-1 text-sm text-neutral-400">Overrides for individual products — {overrideCount} configured. Edits apply instantly.</p>
          </div>
          <div className="relative w-72">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
            <input value={pq} onChange={(e) => setPq(e.target.value)} placeholder="Search products…" className="field !pl-10" />
          </div>
        </div>
        <TableWrap>
          <thead>
            <tr className="border-b border-line">
              <TH>Product</TH><TH>Min / order</TH><TH>Max / order</TH><TH>Max / customer</TH><TH>Multiple purchases</TH><TH>Restrictions</TH><TH></TH>
            </tr>
          </thead>
          <tbody>
            {pList.length === 0 && (
              <EmptyRow colSpan={7}>
                <EmptyState icon={Search} compact title="No products match" desc="Try a different search term." />
              </EmptyRow>
            )}
            {pList.slice(0, 60).map((p) => {
              const pl = productLimits[p.id]
              return (
                <tr key={p.id} className={cx('border-b border-line/50 hover:bg-panel/50', !pl && 'opacity-80')}>
                  <TD>
                    <div className="font-cond font-semibold uppercase tracking-wide text-white">{p.name}</div>
                    <div className="text-xs text-neutral-500">{p.team} · {p.type}</div>
                  </TD>
                  {pl ? (
                    <>
                      <TD><NullNumber value={pl.min} min={1} placeholder="1" className="!w-20" onChange={(v) => setProductLimit(p.id, { ...pl, min: Math.max(1, v ?? 1) })} /></TD>
                      <TD><NullNumber value={pl.maxPerOrder} placeholder="∞" onChange={(v) => setProductLimit(p.id, { ...pl, maxPerOrder: v })} /></TD>
                      <TD><NullNumber value={pl.maxPerCustomer} placeholder="∞" onChange={(v) => setProductLimit(p.id, { ...pl, maxPerCustomer: v })} /></TD>
                      <TD><Toggle checked={pl.allowMultiple} onChange={(v) => setProductLimit(p.id, { ...pl, allowMultiple: v })} label={pl.allowMultiple ? 'Allowed' : 'Once only'} /></TD>
                      <TD><Toggle checked={pl.enabled} onChange={(v) => setProductLimit(p.id, { ...pl, enabled: v })} label={pl.enabled ? 'Active' : 'Paused'} /></TD>
                      <TD className="text-right">
                        <button onClick={() => removeProductLimit(p.id)} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-zred" aria-label="Remove product limits"><Trash2 size={14} /></button>
                      </TD>
                    </>
                  ) : (
                    <>
                      <TD colSpan={5} className="text-xs text-neutral-500">Global defaults apply</TD>
                      <TD className="text-right" colSpan={2}>
                        <button onClick={() => addProductLimit(p.id)} className="chip bg-white/5 text-neutral-300 hover:bg-zred hover:text-white"><Plus size={12} className="inline" /> Add limits</button>
                      </TD>
                    </>
                  )}
                </tr>
              )
            })}
          </tbody>
        </TableWrap>
        <p className="flex items-start gap-2 border border-dashed border-zred/40 bg-zred/5 p-3 text-xs text-neutral-400">
          <Info size={14} className="mt-0.5 shrink-0 text-zred" />
          Spec example pre-seeded: Home Jersey 1–5 · Away Jersey 1–3 · Retro Jersey 1–2 · Training ball 2–10. “Multiple purchases — once only” blocks repeat orders of the same product.
        </p>
      </div>

      {/* -------- customer-specific limits (§25.3) -------- */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="h-display text-2xl">Customer-Specific Limits</h2>
            <p className="mt-1 text-sm text-neutral-400">Individual overrides that beat group and global rules — {customerOverrideCount} configured.</p>
          </div>
          <div className="relative w-72">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
            <input value={cq} onChange={(e) => setCq(e.target.value)} placeholder="Search customers…" className="field !pl-10" />
          </div>
        </div>
        <TableWrap>
          <thead>
            <tr className="border-b border-line">
              <TH>Customer</TH><TH>Segment</TH><TH>Custom limits</TH><TH>Max total units</TH><TH>Max cart value (৳)</TH><TH></TH>
            </tr>
          </thead>
          <tbody>
            {cList.length === 0 && (
              <EmptyRow colSpan={6}>
                <EmptyState icon={Search} compact title="No customers found" desc="Registered storefront customers appear here." />
              </EmptyRow>
            )}
            {cList.slice(0, 60).map((u) => {
              const o = customerLimits[u.id]
              return (
                <tr key={u.id} className="border-b border-line/50 hover:bg-panel/50">
                  <TD>
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center bg-panel2 font-cond text-sm font-bold text-zred">{u.name.slice(0, 2).toUpperCase()}</span>
                      <div>
                        <div className="font-medium text-white">{u.name}</div>
                        <div className="text-xs text-neutral-500">{u.email}</div>
                      </div>
                    </div>
                  </TD>
                  <TD>
                    <select
                      value={u.group ?? 'retail'}
                      onChange={(e) => setGroupOf(u.id, u.name, e.target.value as CustomerGroup)}
                      className="field !w-32 !py-1.5 text-xs"
                      aria-label={`Segment for ${u.name}`}
                    >
                      {GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
                    </select>
                  </TD>
                  {o ? (
                    <>
                      <TD><Toggle checked={o.enabled} onChange={(v) => setCustomerLimit(u.id, { ...o, enabled: v })} label={o.enabled ? 'Active' : 'Paused'} /></TD>
                      <TD><NullNumber value={o.maxTotalUnits} placeholder="∞" onChange={(v) => setCustomerLimit(u.id, { ...o, maxTotalUnits: v })} /></TD>
                      <TD><NullNumber value={o.maxCartValue} placeholder="∞" onChange={(v) => setCustomerLimit(u.id, { ...o, maxCartValue: v })} /></TD>
                      <TD className="text-right">
                        <button onClick={() => removeCustomerLimit(u.id, u.name)} className="grid h-8 w-8 place-items-center border border-line text-neutral-400 hover:text-zred" aria-label="Remove customer override"><Trash2 size={14} /></button>
                      </TD>
                    </>
                  ) : (
                    <>
                      <TD colSpan={3} className="text-xs text-neutral-500">Group & global limits apply</TD>
                      <TD colSpan={2} className="text-right">
                        <button onClick={() => addCustomerLimit(u.id, u.name)} className="chip bg-white/5 text-neutral-300 hover:bg-zred hover:text-white"><Plus size={12} className="inline" /> Add override</button>
                      </TD>
                    </>
                  )}
                </tr>
              )
            })}
          </tbody>
        </TableWrap>
        <p className="text-xs text-neutral-500">Guests are not listed here — they follow the guest checkout restrictions at the top of this page.</p>
      </div>

      {/* -------- business rules (§25.6) -------- */}
      <div className="card p-6">
        <h2 className="font-display text-lg">BUSINESS RULES</h2>
        <ul className="mt-4 grid gap-2.5 text-sm leading-relaxed text-neutral-400 md:grid-cols-2">
          <li>· Global limits are the default configuration for every shopper.</li>
          <li>· Product-specific limits override the global quantity settings.</li>
          <li>· Customer-specific restrictions override group and global limits.</li>
          <li>· Cart limits are enforced before checkout on the storefront.</li>
          <li>· Changing limits never deletes existing cart items — the storefront shows validation warnings instead.</li>
          <li>· Limits are enforced server-side at add-to-cart, cart validation and order placement (§25.4).</li>
        </ul>
        <p className="mt-4 border border-dashed border-line bg-panel/40 p-3 text-xs text-neutral-500">
          Storefront enforcement (cart caps, quantity validation and checkout blocking) is live — see the warning banner in the cart and the checkout gate (§25.4).
        </p>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={doReset}
        title="Reset all purchase limits?"
        message="Global cart limits, per-product rules and customer overrides return to the seeded defaults."
        confirmLabel="Reset limits"
      />
    </div>
  )
}
