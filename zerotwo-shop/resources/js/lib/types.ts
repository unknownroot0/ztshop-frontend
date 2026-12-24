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
