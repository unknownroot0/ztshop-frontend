export type Category = 'club' | 'national' | 'cricket' | 'retro' | 'accessories'

export type Pattern =
  | 'plain'
  | 'stripes'
  | 'hoops'
  | 'sash'
  | 'half'
  | 'center'
  | 'gradient'
  | 'shoulder'

export type Size = 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'XXXL' | 'OS'
export type Version = 'fan' | 'player'

export interface KitColors {
  primary: string
  secondary: string
  pattern: Pattern
  numberColor?: string
}

export interface Product {
  id: string
  slug: string
  name: string
  team: string
  category: Category
  league: string
  type: string
  basePrice: number
  isJersey: boolean
  kit: KitColors
  sizes: Size[]
  badge?: 'NEW' | 'BESTSELLER' | 'LIMITED' | 'HOT'
  rating: number
  reviews: number
  stock: number
  featured?: boolean
  trending?: boolean
  desc: string
  season?: string
  /** Uploaded photo gallery (data URLs) — browser-local, admin-managed. */
  images?: string[]
  /** Product-level sale discount in percent (0–90). */
  discountPct?: number
  /** Per-size stock overlay; when present, a size with 0 units is out of stock. */
  sizeStock?: Partial<Record<Size, number>>
}

export interface Review {
  id: string
  productId: string
  name: string
  rating: number
  title: string
  body: string
  date: string
  verified: boolean
}

export interface Address {
  id: string
  label: string
  name: string
  phone: string
  line1: string
  area: string
  city: string
  postcode: string
  isDefault?: boolean
}

export type AdminRole =
  | 'super_admin'
  | 'store_manager'
  | 'product_manager'
  | 'order_manager'
  | 'content_editor'
  | 'support_agent'
  | 'viewer'

export type AdminSection =
  | 'overview'
  | 'products'
  | 'categories'
  | 'variations'
  | 'inventory'
  | 'limits'
  | 'orders'
  | 'customers'
  | 'coupons'
  | 'banners'
  | 'reviews'
  | 'newsletter'
  | 'shipping'
  | 'payments'
  | 'settings'
  | 'users'
  | 'logs'
  | 'backups'

export interface User {
  id: string
  name: string
  email: string
  phone: string
  password: string
  role: 'customer' | 'admin'
  /** Purchase segment used by cart & purchase limits (§25.3). */
  group?: CustomerGroup
  /** Built-in role id or a custom role id (Phase 4 custom roles). */
  adminRole?: AdminRole | (string & {})
  adminStatus?: 'active' | 'suspended'
  addresses: Address[]
  createdAt: string
}

export interface CartItem {
  productId: string
  size: Size
  version: Version
  qty: number
  customName?: string
  customNumber?: string
}

export interface OrderItem {
  productId: string
  name: string
  team: string
  image?: string
  size: Size
  version: Version
  qty: number
  unit: number
  /** Unit price before an admin manual override — present only when the admin changed the price. */
  origUnit?: number
  customName?: string
  customNumber?: string
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Printing' | 'Shipped' | 'Delivered' | 'Cancelled'

export interface Order {
  id: string
  userId?: string
  email: string
  items: OrderItem[]
  subtotal: number
  discount: number
  shipping: number
  total: number
  coupon?: string
  address: Omit<Address, 'id' | 'label'> & { id?: string }
  payment: string
  status: OrderStatus
  timeline: { status: OrderStatus | 'Placed'; ts: string; note?: string }[]
  createdAt: string
  /** Customer note captured at checkout. */
  notes?: string
  /** Shipping zone name chosen at checkout (Phase 3). */
  zone?: string
  /** Invoice number — generated on placement (Phase 3). */
  invoiceNo?: string
  /** true when the order was created from the admin console. */
  manual?: boolean
}

export interface Coupon {
  id: string
  code: string
  kind: 'percent' | 'fixed' | 'shipping'
  value: number
  minOrder: number
  active: boolean
  uses: number
}

/** Convenience alias for LogEntry.severity. */
export type LogSeverity = NonNullable<LogEntry['severity']>

/** Coupon snapshot applied to the active cart — persists across navigation and reloads. */
export interface AppliedCoupon {
  code: string
  kind: Coupon['kind']
  value: number
}

export interface Settings {
  surchargeXXL: number
  surchargeXXXL: number
  playerUpcharge: number
  customNameFee: number
  customNumberFee: number
  shipDhaka: number
  shipOutside: number
  freeShipOver: number
  codEnabled: boolean
  bkashEnabled: boolean
  nagadEnabled: boolean
  cardEnabled: boolean
  storeName: string
  supportPhone: string
  supportEmail: string
  lowStockThreshold: number
  /** Checkout instructions shown under each payment method (Phase 3). */
  paymentNotes: { cod: string; bkash: string; nagad: string; card: string }
  /** bKash merchant number displayed at checkout (demo). */
  bkashMerchant: string
}

export interface Banner {
  id: string
  slot: 'announcement' | 'hero' | 'promo'
  title: string
  subtitle?: string
  image?: string
  link?: string
  active: boolean
}

/* ---------------- Phase 3 — dynamic storefront content ---------------- */

/** Storefront navigation link managed from Banners & Homepage (§ Phase 3 dynamic navigation). */
export interface NavLinkT {
  id: string
  label: string
  to: string
  active: boolean
}

/** Rotating brand motto (Phase 3 rotating motto collection). */
export interface Motto {
  id: string
  text: string
  active: boolean
}

/** Visibility + order of the homepage content blocks (Phase 3 homepage management). */
export interface HomeSection {
  id: string
  label: string
  active: boolean
}

/** Editable shipping zone (Phase 3 shipping management). */
export interface ShipZone {
  id: string
  zone: string
  areas: string
  fee: number
  time: string
  courier: string
  active: boolean
}

/** Activity log 2.0 — one before→after diff row for edited fields. */
export interface LogChange {
  field: string
  from: string | number | null
  to: string | number | null
}

export interface LogEntry {
  id: string
  ts: string
  user: string
  action: string
  detail: string
  /** Simulated source IP (Phase 4 IP logging). */
  ip?: string
  /** Activity log 2.0 — admin role label at the time of the action. */
  role?: string
  /** Activity log 2.0 — admin section the action happened in. */
  section?: string
  /** Activity log 2.0 — affected entity: order id, product name, coupon code, email… */
  target?: string
  /** Activity log 2.0 — visual severity: info | success | warning | critical. */
  severity?: 'info' | 'success' | 'warning' | 'critical'
  /** Activity log 2.0 — before→after diff of the edited fields. */
  changes?: LogChange[]
  /** Activity log 2.0 — extra key/values: order total, item count, surcharges… */
  meta?: Record<string, string | number>
}

/** Sign-in audit trail (Phase 4 login history). */
export interface LoginEvent {
  id: string
  email: string
  ts: string
  ip: string
  ok: boolean
  method: 'admin' | 'storefront'
}

/** Phase 4 — admin-defined role with its own permission set. */
export interface CustomRole {
  id: string
  label: string
  desc: string
  permissions: AdminSection[]
}

/** Editable per-role section access (Phase 4 granular permissions). */
export type PermissionMatrix = Record<AdminRole, AdminSection[]>

/* ---------------- Phase 4 — backup management (simulated) ---------------- */

export interface BackupDestination {
  id: string
  kind: 'ssh' | 'sftp' | 'ftp'
  name: string
  host: string
  port: number
  user: string
  path: string
  active: boolean
  lastTestOk?: boolean
  lastTestAt?: string
}

export interface BackupJob {
  id: string
  name: string
  scope: 'database' | 'media' | 'full'
  schedule: 'manual' | 'daily' | 'weekly' | 'monthly'
  compression: 'none' | 'gzip'
  incremental: boolean
  destinationId: string
  active: boolean
  /** Keep N run archives per job. */
  retention: number
  lastRunAt?: string
  lastResult?: 'ok' | 'failed'
}

export interface BackupRun {
  id: string
  jobId: string
  jobName: string
  startedAt: string
  sizeMb: number
  type: 'full' | 'incremental'
  result: 'ok' | 'failed'
  destination: string
}

/** Superadmin-controlled quotas (Phase 4). */
export interface BackupLimits {
  maxDestinations: number
  maxJobs: number
}

/* ---------------- Order status flow (Phase 3) ---------------- */

/** Allowed status transitions — the admin status select only offers these. */
export const ORDER_FLOW: Record<OrderStatus, OrderStatus[]> = {
  Pending: ['Confirmed', 'Printing', 'Cancelled'],
  Confirmed: ['Printing', 'Shipped', 'Cancelled'],
  Printing: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
}

/* ---------------- Cart & purchase limits (plan §25) ---------------- */

/** Customer segments for §25.3 — stored on User.group. */
export type CustomerGroup = 'retail' | 'wholesale' | 'vip'

/** §25.2 — per-product quantity restrictions (override global defaults). */
export interface ProductLimit {
  /** Minimum units per order for this product. */
  min: number
  /** Maximum units of this product in one order (null = unlimited). */
  maxPerOrder: number | null
  /** Maximum units per customer across orders (null = unlimited). */
  maxPerCustomer: number | null
  /** Allow or prevent multiple purchases of this product. */
  allowMultiple: boolean
  /** Enable or disable the individual restrictions for this product. */
  enabled: boolean
}

/** Purchase caps for a customer group (null = inherit global limits). */
export interface GroupLimit {
  maxTotalUnits: number | null
  maxCartValue: number | null
}

/** §25.3 — per-customer overrides on top of group/global limits. */
export interface CustomerLimitOverride {
  enabled: boolean
  maxTotalUnits: number | null
  maxCartValue: number | null
  note?: string
}

/** §25.1 — global cart limits (the default configuration). */
export interface PurchaseLimitsConfig {
  enabled: boolean
  /** Which shoppers the limits apply to. */
  appliesTo: 'guests' | 'customers' | 'both'
  /** Maximum different products in one cart (null = unlimited). */
  maxDistinctProducts: number | null
  /** Maximum total units in one cart (null = unlimited). */
  maxTotalUnits: number | null
  /** Maximum cart value in ৳ (null = unlimited). */
  maxCartValue: number | null
  /** Minimum total units in one cart (null = none). */
  minCartQty: number | null
  /** Whether guests can check out at all. */
  guestCheckoutEnabled: boolean
  /** Maximum cart value for guest checkout (null = unlimited). */
  guestMaxCartValue: number | null
  /** Per-group caps (§25.3). */
  groupLimits: Record<CustomerGroup, GroupLimit>
}
