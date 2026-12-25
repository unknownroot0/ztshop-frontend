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

export interface User {
  id: string
  name: string
  email: string
  phone: string
  password: string
  role: 'customer' | 'admin'
  /** Purchase segment used by cart & purchase limits (§25.3). */
  group?: CustomerGroup
  adminRole?: AdminRole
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

export interface LogEntry {
  id: string
  ts: string
  user: string
  action: string
  detail: string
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
