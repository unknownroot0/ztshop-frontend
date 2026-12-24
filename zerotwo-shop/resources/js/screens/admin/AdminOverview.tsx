import {  useMemo  } from 'react'
import { Link } from '../../lib/router'
import {
  ShoppingCart, TrendingUp, Users, Package, Wallet, AlertTriangle, ArrowRight,
  Plus, Ticket, Megaphone, Boxes, ScrollText, Activity,
} from 'lucide-react'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, Tooltip, CartesianGrid, BarChart, Bar, PieChart, Pie, Cell,
} from 'recharts'
import { useStore } from '../../lib/store'
import { bdt, formatDate, formatDateTime, cx } from '../../lib/utils'
import { StatCard, PageHead, TH, TD, TableWrap, EmptyState } from './ui'

const STATUS_COLORS: Record<string, string> = {
  Pending: '#f59e0b', Confirmed: '#3b82f6', Printing: '#a855f7', Shipped: '#06b6d4', Delivered: '#10b981', Cancelled: '#e5152c',
}

export default function AdminOverview() {
  const { orders, products, users, settings, logs } = useStore()

  const revenue = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0)
  const lowStock = products.filter((p) => p.stock <= settings.lowStockThreshold)

  // revenue trend (last 14 days, synthesized from order dates + demo baseline)
  const trend = useMemo(() => {
    const days: { d: string; rev: number; orders: number }[] = []
    for (let i = 13; i >= 0; i--) {
      const dt = new Date(Date.now() - i * 86400000)
      const key = dt.toISOString().slice(0, 10)
      const dayOrders = orders.filter((o) => o.createdAt.slice(0, 10) === key && o.status !== 'Cancelled')
      const wave = 3800 + Math.round(Math.abs(Math.sin(i * 1.3)) * 5200) + (14 - i) * 260
      days.push({ d: dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), rev: dayOrders.reduce((s, o) => s + o.total, 0) + wave, orders: dayOrders.length + 6 + (i % 4) })
    }
    return days
  }, [orders])

  const byStatus = useMemo(() => {
    const map = new Map<string, number>()
    for (const o of orders) map.set(o.status, (map.get(o.status) ?? 0) + 1)
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }))
  }, [orders])

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; rev: number }>()
    for (const o of orders) for (const i of o.items) {
      const cur = map.get(i.productId) ?? { name: i.name, qty: 0, rev: 0 }
      cur.qty += i.qty
      cur.rev += i.unit * i.qty
      map.set(i.productId, cur)
    }
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty).slice(0, 5)
  }, [orders])

  const catBars = useMemo(() => {
    const cats = ['club', 'national', 'cricket', 'retro', 'accessories']
    return cats.map((c) => ({
      cat: c[0].toUpperCase() + c.slice(1),
      items: products.filter((p) => p.category === c).length,
      stock: products.filter((p) => p.category === c).reduce((s, p) => s + p.stock, 0),
    }))
  }, [products])

  const QUICK_ACTIONS = [
    { to: '/admin/products', icon: Plus, label: 'Add product', desc: 'Create a kit with live preview' },
    { to: '/admin/coupons', icon: Ticket, label: 'New coupon', desc: 'Launch a discount code' },
    { to: '/admin/banners', icon: Megaphone, label: 'Update banners', desc: 'Hero & ticker content' },
    { to: '/admin/inventory', icon: Boxes, label: 'Adjust stock', desc: 'Keep counts accurate' },
    { to: '/admin/orders', icon: ShoppingCart, label: 'Process orders', desc: 'Advance order status' },
  ]

  return (
    <div className="space-y-8">
      <PageHead
        title="Dashboard Overview"
        sub="Store performance at a glance — demo analytics from browser data."
        action={<Link to="/admin/products" className="btn btn-red !py-2.5">Manage products</Link>}
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Wallet} value={bdt(revenue)} label="Total revenue" sub="+12.4%" tone="red" />
        <StatCard icon={ShoppingCart} value={orders.length} label="Orders placed" sub="+3 this week" />
        <StatCard icon={Package} value={products.length} label="Products live" />
        <StatCard icon={Users} value={users.length} label="Registered users" sub="+2 this month" />
      </div>

      {/* quick actions */}
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <span className="section-label mr-1">Quick actions</span>
        {QUICK_ACTIONS.map((a) => (
          <Link key={a.to} to={a.to} className="group/qa flex min-w-40 flex-1 items-center gap-3 border border-line px-4 py-3 transition-all hover:border-zred/60 hover:bg-zred/5">
            <span className="grid h-9 w-9 shrink-0 place-items-center bg-zred/15 text-zred transition-colors group-hover/qa:bg-zred group-hover/qa:text-white"><a.icon size={16} /></span>
            <span className="min-w-0">
              <span className="block font-cond text-xs font-semibold uppercase tracking-wider text-white">{a.label}</span>
              <span className="block truncate text-[11px] text-neutral-500">{a.desc}</span>
            </span>
          </Link>
        ))}
      </div>

      {/* charts */}
      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg">REVENUE — LAST 14 DAYS</h2>
            <span className="chip bg-emerald-500/15 text-emerald-400"><TrendingUp size={12} /> +18.2%</span>
          </div>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 4, right: 8, bottom: 0, left: -14 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e5152c" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#e5152c" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="d" tick={{ fill: '#8a8a93', fontSize: 11 }} axisLine={false} tickLine={false} interval={3} />
                <Tooltip
                  contentStyle={{ background: '#1b1b21', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 0, fontFamily: 'Oswald', fontSize: 13 }}
                  labelStyle={{ color: '#fff' }}
                  formatter={(v) => [bdt(Number(v ?? 0)), 'Revenue']}
                />
                <Area type="monotone" dataKey="rev" stroke="#e5152c" strokeWidth={2.5} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display text-lg">ORDERS BY STATUS</h2>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={54} outerRadius={86} paddingAngle={3} strokeWidth={0}>
                  {byStatus.map((s) => <Cell key={s.name} fill={STATUS_COLORS[s.name] ?? '#666'} />)}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1b1b21', border: '1px solid rgba(255,255,255,0.1)', fontFamily: 'Oswald', fontSize: 13 }}
                  formatter={(v, n) => [v, n]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {byStatus.map((s) => (
              <span key={s.name} className="chip bg-white/5 text-neutral-300">
                <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLORS[s.name] }} /> {s.name} · {s.value}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* catalog bars */}
        <div className="card p-6">
          <h2 className="font-display text-lg">CATALOG — ITEMS & STOCK BY COLLECTION</h2>
          <div className="mt-5 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catBars} margin={{ top: 4, right: 8, bottom: 0, left: -14 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="cat" tick={{ fill: '#8a8a93', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(229,21,44,0.08)' }}
                  contentStyle={{ background: '#1b1b21', border: '1px solid rgba(255,255,255,0.1)', fontFamily: 'Oswald', fontSize: 13 }}
                />
                <Bar dataKey="items" name="Products" fill="#e5152c" maxBarSize={26} />
                <Bar dataKey="stock" name="Stock units" fill="#3d3d46" maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* top products */}
        <div className="card p-6">
          <h2 className="font-display text-lg">TOP SELLING PRODUCTS</h2>
          <div className="mt-4 space-y-3">
            {topProducts.map((p, i) => (
              <div key={p.name} className="flex items-center gap-4">
                <span className="num-font w-6 text-lg text-zred">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-cond text-sm font-semibold uppercase tracking-wide">{p.name}</div>
                  <div className="mt-1 h-1.5 w-full bg-panel2"><div className="h-full bg-zred" style={{ width: `${(p.qty / (topProducts[0]?.qty || 1)) * 100}%` }} /></div>
                </div>
                <span className="shrink-0 text-xs text-neutral-400">{p.qty} pcs · {bdt(p.rev)}</span>
              </div>
            ))}
            {topProducts.length === 0 && <p className="text-sm text-neutral-500">No sales data yet.</p>}
          </div>
        </div>
      </div>

      {/* recent orders + low stock */}
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg">RECENT ORDERS</h2>
            <Link to="/admin/orders" className="text-xs font-semibold uppercase tracking-widest text-zred">All orders →</Link>
          </div>
          <TableWrap>
            <thead><tr className="border-b border-line"><TH>Order</TH><TH>Customer</TH><TH>Total</TH><TH>Status</TH><TH>Date</TH></tr></thead>
            <tbody>
              {orders.slice(0, 6).map((o) => (
                <tr key={o.id} className="border-b border-line/50 hover:bg-panel/50">
                  <TD><Link to="/admin/orders" className="num-font text-white hover:text-zred">{o.id}</Link></TD>
                  <TD>{o.address.name}</TD>
                  <TD className="num-font">{bdt(o.total)}</TD>
                  <TD><span className="chip" style={{ background: (STATUS_COLORS[o.status] ?? '#666') + '22', color: STATUS_COLORS[o.status] }}>{o.status}</span></TD>
                  <TD className="text-xs">{formatDate(o.createdAt)}</TD>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg">LOW STOCK ALERTS</h2>
            <Link to="/admin/inventory" className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-widest text-amber-400"><AlertTriangle size={13} /> Manage →</Link>
          </div>
          <div className="card divide-y divide-line/60">
            {lowStock.slice(0, 6).map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="truncate font-cond text-sm font-semibold uppercase tracking-wide">{p.name}</div>
                  <div className="text-xs text-neutral-500">{p.team}</div>
                </div>
                <span className={cx('chip shrink-0', p.stock === 0 ? 'bg-zred text-white' : 'bg-amber-500/15 text-amber-400')}>
                  {p.stock === 0 ? 'OUT' : `${p.stock} left`}
                </span>
              </div>
            ))}
            {lowStock.length === 0 && <p className="p-5 text-sm text-neutral-500">All products above threshold ({settings.lowStockThreshold}).</p>}
          </div>
          <Link to="/admin/inventory" className="btn btn-dark mt-4 w-full">Open inventory <ArrowRight size={14} /></Link>
        </div>
      </div>

      {/* recent activity */}
      <div className="card p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg"><Activity size={17} className="text-zred" /> RECENT ACTIVITY</h2>
          <Link to="/admin/logs" className="text-xs font-semibold uppercase tracking-widest text-zred">Full log →</Link>
        </div>
        {logs.length === 0 ? (
          <EmptyState compact icon={ScrollText} title="No activity yet" desc="Admin actions — product edits, order updates, settings changes — are recorded here."
            action={<Link to="/admin/products" className="btn btn-dark !py-2">Make a change</Link>} />
        ) : (
          <ul className="mt-4 grid gap-x-8 gap-y-3 md:grid-cols-2">
            {logs.slice(0, 8).map((l) => (
              <li key={l.id} className="flex items-center gap-3 border-b border-line/40 pb-3 text-sm">
                <span className="chip shrink-0 bg-white/5 text-neutral-300">{l.action}</span>
                <span className="min-w-0 flex-1 truncate text-neutral-300">{l.detail}</span>
                <span className="shrink-0 text-xs text-neutral-600">{formatDateTime(l.ts)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
