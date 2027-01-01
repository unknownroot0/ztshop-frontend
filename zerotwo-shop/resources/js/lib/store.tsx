/* eslint-disable react-hooks/rules-of-hooks */
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type {
  Product, User, CartItem, Order, OrderItem, Coupon, Settings, Review, Banner, LogEntry, Address, Category, AdminRole, AdminSection,
  AppliedCoupon,
  ProductLimit, CustomerLimitOverride, PurchaseLimitsConfig, NavLinkT, Motto, HomeSection, ShipZone,
  CustomRole, PermissionMatrix, LoginEvent,
} from './types'
import {
  PRODUCTS, SEED_REVIEWS, SEED_COUPONS, SEED_SETTINGS, SEED_BANNERS, SEED_ORDERS, ROLE_PERMISSIONS,
  SEED_LIMITS, SEED_PRODUCT_LIMITS, SEED_NAV_LINKS, SEED_MOTTOS, SEED_HOME_SECTIONS, SEED_SHIP_ZONES,
  ADMIN_ROLES, CATEGORIES,
} from './data'
import { uid, nextOrderId, lineTotal } from './utils'
import { maxAddableForProduct, type AddResult } from './cartRules'
import {
  fetchCatalog, adminSaveProduct, adminDeleteProduct, adminRenameTeam, adminResetCatalog,
  adminSaveCoupon, adminDeleteCoupon, adminSaveBanner, adminDeleteBanner,
  serverAddReview, serverDeleteReview, type CategoryInfo, type CatalogPayload,
} from './api'

export type { CategoryInfo }

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}
function save<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch { /* ignore */ }
}

/** Activity log 2.0 — admin section derived from the action prefix (extra.section overrides). */
const LOG_ACTION_SECTIONS: [RegExp, AdminSection][] = [
  [/^order/, 'orders'],
  [/^product|^catalog/, 'products'],
  [/^coupon/, 'coupons'],
  [/^shipping/, 'shipping'],
  [/^payments/, 'payments'],
  [/^banner|^nav\.|^motto|^home/, 'banners'],
  [/^settings|^store\.|^variations/, 'settings'],
  [/^limits/, 'limits'],
  [/^customer\./, 'customers'],
  [/^admin\.|^user\.|^permissions\.|^role\.|^install\./, 'users'],
]

export interface Toast { id: string; msg: string; kind: 'ok' | 'warn' | 'info' }

interface Store {
  // catalog (Phase 4 — hydrated from /api/catalog; writes go to the controllers)
  products: Product[]
  /** Storefront collections from the database (offline fallback: CATEGORIES). */
  categories: CategoryInfo[]
  upsertProduct: (p: Product) => Promise<{ ok: boolean; product: Product; persisted: boolean; error?: string }>
  deleteProduct: (id: string) => Promise<{ ok: boolean; persisted: boolean }>
  resetProducts: () => Promise<{ ok: boolean; persisted: boolean }>
  renameTeam: (from: string, to: string) => Promise<{ ok: boolean; updated?: number; persisted: boolean; error?: string }>
  productBySlugOrId: (key: string) => Product | undefined
  // settings
  settings: Settings
  updateSettings: (patch: Partial<Settings>) => void
  // cart & purchase limits (§25)
  limits: PurchaseLimitsConfig
  updateLimits: (patch: Partial<PurchaseLimitsConfig>) => void
  productLimits: Record<string, ProductLimit>
  setProductLimit: (productId: string, pl: ProductLimit | null) => void
  customerLimits: Record<string, CustomerLimitOverride>
  setCustomerLimit: (userId: string, o: CustomerLimitOverride | null) => void
  resetLimits: () => void
  // cart
  cart: CartItem[]
  addToCart: (item: CartItem) => AddResult
  updateCartQty: (idx: number, qty: number) => { ok: boolean; message?: string; max?: number | null }
  removeCartItem: (idx: number) => void
  clearCart: () => void
  cartCount: number
  cartSubtotal: number
  // wishlist
  wishlist: string[]
  toggleWishlist: (id: string) => void
  inWishlist: (id: string) => boolean
  // auth
  users: User[]
  session: User | null
  login: (email: string, password: string, method?: 'admin' | 'storefront') => { ok: boolean; error?: string }
  register: (name: string, email: string, phone: string, password: string) => { ok: boolean; error?: string }
  /** Phase 5 first-run setup — creates the bootstrap Super Admin when no accounts exist and signs it in. */
  bootstrapAdmin: (name: string, email: string, password: string) => { ok: boolean; error?: string }
  logout: () => void
  /** Hosting auth — mirror the Laravel session user (Inertia shared props) into the store
      so adminRole/canAccess/footer identity work for server sessions too. */
  syncServerUser: (u: { id: number; name: string; email: string; role: 'customer' | 'admin'; adminRole: string | null; adminStatus: string | null; mustSetPassword?: boolean } | null) => void
  updateProfile: (patch: Partial<User>) => void
  addUser: (u: User) => void
  updateUser: (id: string, patch: Partial<User>) => void
  deleteUser: (id: string) => void
  addAddress: (a: Omit<Address, 'id'>) => void
  deleteAddress: (id: string) => void
  setDefaultAddress: (id: string) => void
  changePassword: (current: string, next: string) => { ok: boolean; error?: string }
  // admin rbac (Phase 4 — editable granular permissions + custom roles)
  adminRole: string
  canAccess: (section: AdminSection) => boolean
  permissions: PermissionMatrix
  updateRolePermissions: (role: AdminRole, sections: AdminSection[]) => void
  resetPermissions: () => void
  customRoles: CustomRole[]
  saveCustomRole: (r: CustomRole) => void
  deleteCustomRole: (id: string) => void
  roleLabelOf: (id: string) => string
  // orders
  orders: Order[]
  placeOrder: (o: Omit<Order, 'id' | 'timeline' | 'createdAt'>) => Order
  setOrderStatus: (id: string, status: Order['status'], note?: string) => void
  editOrder: (id: string, patch: { items?: OrderItem[]; subtotal?: number; total?: number; shipping?: number; discount?: number; address?: Order['address']; payment?: string }, note: string) => void
  // coupons
  coupons: Coupon[]
  saveCoupon: (c: Coupon) => Promise<{ ok: boolean; persisted: boolean; error?: string }>
  deleteCoupon: (id: string) => Promise<{ ok: boolean; persisted: boolean }>
  validateCoupon: (code: string, subtotal: number) => { ok: boolean; error?: string; coupon?: Coupon }
  applyCouponUse: (code: string) => void
  /** Coupon applied to the active cart — lives in the store so it survives navigation/reload. */
  appliedCoupon: AppliedCoupon | null
  applyCouponToCart: (code: string, subtotal: number) => { ok: boolean; error?: string; coupon?: Coupon }
  removeCoupon: () => void
  // reviews
  reviews: Review[]
  allReviews: Review[]
  hiddenReviewIds: string[]
  addReview: (r: Omit<Review, 'id' | 'date'>) => void
  deleteReview: (id: string) => void
  setReviewVisible: (id: string, visible: boolean) => void
  // newsletter
  newsletter: { id: string; email: string; ts: string }[]
  subscribeNewsletter: (email: string) => { ok: boolean; error?: string }
  removeNewsletter: (id: string) => void
  // banners
  banners: Banner[]
  saveBanner: (b: Banner) => Promise<{ ok: boolean; persisted: boolean; error?: string }>
  deleteBanner: (id: string) => Promise<{ ok: boolean; persisted: boolean }>
  // dynamic storefront content (Phase 3)
  navLinks: NavLinkT[]
  saveNavLink: (l: NavLinkT) => void
  deleteNavLink: (id: string) => void
  moveNavLink: (id: string, dir: -1 | 1) => void
  mottos: Motto[]
  saveMotto: (m: Motto) => void
  deleteMotto: (id: string) => void
  homeSections: HomeSection[]
  saveHomeSection: (s: HomeSection) => void
  moveHomeSection: (id: string, dir: -1 | 1) => void
  shipZones: ShipZone[]
  saveShipZone: (z: ShipZone) => void
  deleteShipZone: (id: string) => void
  // logs
  logs: LogEntry[]
  addLog: (action: string, detail: string, extra?: Partial<Omit<LogEntry, 'id' | 'ts' | 'user' | 'action' | 'detail'>>) => void
  clearLogs: () => void
  // login history (Phase 4)
  loginHistory: LoginEvent[]
  recordLogin: (email: string, ok: boolean, method: 'admin' | 'storefront') => void
  clearLoginHistory: () => void
  // toasts
  toasts: Toast[]
  toast: (msg: string, kind?: Toast['kind']) => void
  // recently viewed
  recent: string[]
  pushRecent: (id: string) => void
  // admin session flag
  adminUnlocked: boolean
  unlockAdmin: () => void
}

const Ctx = createContext<Store | null>(null)

const LS = {
  /* Phase 4 hydration: products/categories cache the full server catalog
     (v2 — the pre-hydration key held a partial demo overlay map). */
  products: 'zt_products_v2', categories: 'zt_categories',
  settings: 'zt_settings', cart: 'zt_cart', wishlist: 'zt_wishlist',
  users: 'zt_users', session: 'zt_session', orders: 'zt_orders', coupons: 'zt_coupons',
  reviews: 'zt_reviews', newsletter: 'zt_newsletter', banners: 'zt_banners', logs: 'zt_logs',
  adminUnlocked: 'zt_admin_unlocked', reviewsHidden: 'zt_reviews_hidden', recent: 'zt_recent',
  limits: 'zt_limits', productLimits: 'zt_plimits', customerLimits: 'zt_climits',
  navLinks: 'zt_nav', mottos: 'zt_mottos', homeSections: 'zt_home_sections', shipZones: 'zt_ship_zones',
  permissions: 'zt_permissions', customRoles: 'zt_roles', loginHistory: 'zt_login_history',
  coupon: 'zt_coupon',
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  /* Phase 4 — catalog hydrates from /api/catalog; the cached copy (or the
     SEED_* dataset offline) boots first so the paint is synchronous. */
  const [products, setProducts] = useState<Product[]>(() => load<Product[]>(LS.products, PRODUCTS))
  const [categories, setCategories] = useState<CategoryInfo[]>(() => load<CategoryInfo[]>(LS.categories, CATEGORIES))
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = load<Partial<Settings> | null>(LS.settings, null)
    const merged = { ...SEED_SETTINGS, ...(saved ?? {}) }
    // deep-merge nested demo defaults added in later phases
    merged.paymentNotes = { ...SEED_SETTINGS.paymentNotes, ...(saved?.paymentNotes ?? {}) }
    return merged
  })
  const [limits, setLimits] = useState<PurchaseLimitsConfig>(() => {
    const saved = load<Partial<PurchaseLimitsConfig> | null>(LS.limits, null)
    if (!saved) return SEED_LIMITS
    return { ...SEED_LIMITS, ...saved, groupLimits: { ...SEED_LIMITS.groupLimits, ...(saved.groupLimits ?? {}) } }
  })
  const [productLimits, setProductLimits] = useState<Record<string, ProductLimit>>(() => load(LS.productLimits, SEED_PRODUCT_LIMITS))
  const [customerLimits, setCustomerLimits] = useState<Record<string, CustomerLimitOverride>>(() => load(LS.customerLimits, {}))
  const [cart, setCart] = useState<CartItem[]>(() => load(LS.cart, []))
  const [wishlist, setWishlist] = useState<string[]>(() => load(LS.wishlist, []))
  /* Phase 5 de-demo — no accounts ship with the app. The first visitor of
     /admin creates the bootstrap Super Admin (AdminLayout setup screen);
     customers self-register; further admins come from the invite flow. */
  const [users, setUsers] = useState<User[]>(() => load(LS.users, []))
  const [sessionId, setSessionId] = useState<string | null>(() => load(LS.session, null))
  const [orders, setOrders] = useState<Order[]>(() => load(LS.orders, SEED_ORDERS))
  const [coupons, setCoupons] = useState<Coupon[]>(() => load(LS.coupons, SEED_COUPONS))
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(() => load(LS.coupon, null))
  const [reviews, setReviews] = useState<Review[]>(() => load(LS.reviews, SEED_REVIEWS))
  const [reviewsHidden, setReviewsHidden] = useState<string[]>(() => load(LS.reviewsHidden, []))
  const [newsletter, setNewsletter] = useState<{ id: string; email: string; ts: string }[]>(() =>
    load(LS.newsletter, [
      { id: 'n1', email: 'fan1@example.com', ts: '2025-11-02' },
      { id: 'n2', email: 'tigerfan@example.com', ts: '2025-11-19' },
      { id: 'n3', email: 'ultras@example.com', ts: '2025-12-05' },
    ]))
  const [banners, setBanners] = useState<Banner[]>(() => load(LS.banners, SEED_BANNERS))
  const [navLinks, setNavLinks] = useState<NavLinkT[]>(() => load(LS.navLinks, SEED_NAV_LINKS))
  const [mottos, setMottos] = useState<Motto[]>(() => load(LS.mottos, SEED_MOTTOS))
  const [homeSections, setHomeSections] = useState<HomeSection[]>(() => load(LS.homeSections, SEED_HOME_SECTIONS))
  const [shipZones, setShipZones] = useState<ShipZone[]>(() => load(LS.shipZones, SEED_SHIP_ZONES))
  const [permissions, setPermissions] = useState<PermissionMatrix>(() => {
    const saved = load<Partial<PermissionMatrix> | null>(LS.permissions, null)
    return { ...ROLE_PERMISSIONS, ...(saved ?? {}) }
  })
  const [customRoles, setCustomRoles] = useState<CustomRole[]>(() => load(LS.customRoles, []))
  const [loginHistory, setLoginHistory] = useState<LoginEvent[]>(() => load(LS.loginHistory, []))
  const [logs, setLogs] = useState<LogEntry[]>(() => load(LS.logs, []))
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(() => load(LS.adminUnlocked, false))
  const [recent, setRecent] = useState<string[]>(() => load(LS.recent, []))
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastTimer = useRef<number[]>([])

  // ---- persistence ----
  useEffect(() => save(LS.cart, cart), [cart])
  useEffect(() => save(LS.wishlist, wishlist), [wishlist])
  useEffect(() => save(LS.users, users), [users])
  useEffect(() => save(LS.session, sessionId), [sessionId])
  useEffect(() => save(LS.orders, orders), [orders])
  useEffect(() => save(LS.coupons, coupons), [coupons])
  useEffect(() => save(LS.coupon, appliedCoupon), [appliedCoupon])
  useEffect(() => save(LS.reviews, reviews), [reviews])
  useEffect(() => save(LS.reviewsHidden, reviewsHidden), [reviewsHidden])
  useEffect(() => save(LS.newsletter, newsletter), [newsletter])
  useEffect(() => save(LS.banners, banners), [banners])
  useEffect(() => save(LS.navLinks, navLinks), [navLinks])
  useEffect(() => save(LS.mottos, mottos), [mottos])
  useEffect(() => save(LS.homeSections, homeSections), [homeSections])
  useEffect(() => save(LS.shipZones, shipZones), [shipZones])
  useEffect(() => save(LS.permissions, permissions), [permissions])
  useEffect(() => save(LS.customRoles, customRoles), [customRoles])
  useEffect(() => save(LS.loginHistory, loginHistory), [loginHistory])

  // §25.4 — restrictions update immediately when an admin changes settings in
  // another tab: re-read the limit keys from localStorage on `storage` events.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LS.limits && e.newValue) {
        try { setLimits((prev) => ({ ...prev, ...JSON.parse(e.newValue!) })) } catch { /* ignore */ }
      }
      if (e.key === LS.productLimits && e.newValue) {
        try { setProductLimits(JSON.parse(e.newValue!)) } catch { /* ignore */ }
      }
      if (e.key === LS.customerLimits && e.newValue) {
        try { setCustomerLimits(JSON.parse(e.newValue!)) } catch { /* ignore */ }
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  useEffect(() => save(LS.logs, logs), [logs])
  useEffect(() => save(LS.settings, settings), [settings])
  useEffect(() => save(LS.limits, limits), [limits])
  useEffect(() => save(LS.productLimits, productLimits), [productLimits])
  useEffect(() => save(LS.customerLimits, customerLimits), [customerLimits])
  useEffect(() => save(LS.adminUnlocked, adminUnlocked), [adminUnlocked])
  useEffect(() => save(LS.recent, recent), [recent])

  const toast = (msg: string, kind: Toast['kind'] = 'ok') => {
    const t = { id: uid('t'), msg, kind }
    setToasts((prev) => [...prev.slice(-2), t])
    toastTimer.current.push(window.setTimeout(() => setToasts((p) => p.filter((x) => x.id !== t.id)), 2800))
  }

  /* Hosting auth — the Laravel session user, mirrored from Inertia shared props
     by AdminLayout/the auth screens. Falls back to the demo session offline. */
  const [serverSession, setServerSession] = useState<User | null>(null)
  const session = useMemo(() => users.find((u) => u.id === sessionId) ?? serverSession, [users, sessionId, serverSession])

  const syncServerUser = (u: { id: number; name: string; email: string; role: 'customer' | 'admin'; adminRole: string | null; adminStatus: string | null; mustSetPassword?: boolean } | null) => {
    if (!u) { setServerSession(null); return }
    setServerSession({
      id: `srv-${u.id}`,
      name: u.name,
      email: u.email,
      phone: '',
      password: '',          // never mirrored to the client store
      role: u.role,
      adminRole: u.adminRole ?? undefined,
      adminStatus: (u.adminStatus as 'active' | 'suspended' | null | undefined) ?? undefined,
      addresses: [],
      createdAt: new Date().toISOString(),
    })
  }

  const updateSettings = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }))

  // ---------- catalog (Phase 4 — hydrated + write-through) ----------
  /* Full-list cache under LS.products (v2) — the server is the source of
     truth; the cache only keeps the storefront paintable while offline. */
  const persistProducts = (list: Product[]) => {
    setProducts(list)
    save(LS.products, list)
  }

  /* Replace every hydrated slice with the server payload (first paint from
     the DB, and the catalog-reset response reuses the same path). */
  const hydrateCatalog = (payload: CatalogPayload) => {
    setCategories(payload.categories)
    save(LS.categories, payload.categories)
    persistProducts(payload.products)
    setCoupons(payload.coupons)
    setBanners(payload.banners)
    setReviews(payload.reviews)
    setLimits(payload.limits)
    setProductLimits(payload.productLimits)
    setShipZones(payload.shipZones)
    setSettings((prev) => ({ ...prev, ...payload.pricing }))
  }

  /* Hydrate once per page load. Failure keeps the cached/SEED boot data —
     the storefront stays usable offline (documented fallback). */
  useEffect(() => {
    let alive = true
    fetchCatalog().then((payload) => { if (payload && alive) hydrateCatalog(payload) }).catch(() => { /* offline — keep cache */ })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const upsertProduct = async (p: Product) => {
    const isNew = !products.some((x) => x.id === p.id)
    const res = await adminSaveProduct(p, isNew)
    if (res.ok && res.row) {
      const row = res.row
      persistProducts(isNew ? [...products, row] : products.map((x) => (x.id === row.id ? row : x)))
      addLog(isNew ? 'product.create' : 'product.update', isNew ? `Created ${p.name}` : `Updated ${p.name}`, { target: p.name, severity: isNew ? 'success' : 'info' })
      return { ok: true, product: row, persisted: res.reachable }
    }
    if (!res.ok) {
      return { ok: false, product: p, persisted: false, error: res.error }
    }
    /* API unreachable — offline demo fallback keeps the console usable */
    persistProducts(isNew ? [...products, p] : products.map((x) => (x.id === p.id ? p : x)))
    addLog(isNew ? 'product.create' : 'product.update', isNew ? `Created ${p.name}` : `Updated ${p.name}`, { target: p.name, severity: isNew ? 'success' : 'info' })
    return { ok: true, product: p, persisted: false }
  }
  const deleteProduct = async (id: string) => {
    const gone = products.find((p) => p.id === id)
    const res = await adminDeleteProduct(id)
    persistProducts(products.filter((p) => p.id !== id))
    setProductLimits((prev) => {
      if (!prev[id]) return prev
      const copy = { ...prev }
      delete copy[id]
      return copy
    })
    addLog('product.delete', `Deleted ${gone?.name ?? id}`, { target: gone?.name ?? id, severity: 'critical' })
    return { ok: true, persisted: res?.ok === true }
  }
  const resetProducts = async () => {
    const payload = await adminResetCatalog()
    if (payload) {
      hydrateCatalog(payload)
      addLog('catalog.reset', 'Catalog restored to the shipped demo dataset', { severity: 'critical' })
      return { ok: true, persisted: true }
    }
    /* offline — restore the bundled demo dataset locally */
    localStorage.removeItem(LS.products)
    setProducts(PRODUCTS)
    addLog('catalog.reset', 'Restored original demo catalog (offline) — all catalog edits discarded', { severity: 'critical' })
    return { ok: true, persisted: false }
  }
  const renameTeam = async (from: string, to: string) => {
    const res = await adminRenameTeam(from, to)
    if (res === null) {
      /* offline — legacy local propagation */
      persistProducts(products.map((p) => (p.team === from ? { ...p, team: to } : p)))
      return { ok: true, persisted: false }
    }
    if (!res.ok) {
      return { ok: false, persisted: true, error: res.error }
    }
    persistProducts(products.map((p) => (p.team === from ? { ...p, team: to } : p)))
    return { ok: true, updated: res.updated, persisted: true }
  }
  const productBySlugOrId = (key: string) => products.find((p) => p.slug === key || p.id === key)

  // ---------- cart & purchase limits (§25) ----------
  const updateLimits = (patch: Partial<PurchaseLimitsConfig>) => setLimits((prev) => ({ ...prev, ...patch }))
  const setProductLimit = (productId: string, pl: ProductLimit | null) =>
    setProductLimits((prev) => {
      const copy = { ...prev }
      if (pl) copy[productId] = pl
      else delete copy[productId]
      return copy
    })
  const setCustomerLimit = (userId: string, o: CustomerLimitOverride | null) =>
    setCustomerLimits((prev) => {
      const copy = { ...prev }
      if (o) copy[userId] = o
      else delete copy[userId]
      return copy
    })
  const resetLimits = () => {
    localStorage.removeItem(LS.limits)
    localStorage.removeItem(LS.productLimits)
    localStorage.removeItem(LS.customerLimits)
    setLimits(SEED_LIMITS)
    setProductLimits(SEED_PRODUCT_LIMITS)
    setCustomerLimits({})
    addLog('limits.reset', 'Cart & purchase limits restored to demo defaults', { severity: 'warning', target: 'Cart & purchase limits' })
  }

  // ---------- cart ----------
  const cartCtx = () => ({ limits, productLimits, customerLimits, products, settings, session, orders, cart })

  const addToCart = (item: CartItem): AddResult => {
    const p = products.find((x) => x.id === item.productId)
    if (!p) return { ok: false, added: 0, maxAddable: 0, message: 'Product not available.' }
    const max = maxAddableForProduct(p, cartCtx())
    let qty = item.qty
    if (max !== null && qty > max) qty = Math.max(0, max)
    if (qty === 0) {
      const pl = productLimits[item.productId]
      const purchasedBought = !session ? 0 : orders
        .filter((o) => o.userId === session.id && o.status !== 'Cancelled')
        .flatMap((o) => o.items).filter((i) => i.productId === item.productId)
        .reduce((s, i) => s + i.qty, 0)
      const message = pl && pl.enabled && !pl.allowMultiple && purchasedBought > 0
        ? `${p.name} is limited to one purchase per customer — you already ordered it.`
        : p.stock <= 0
          ? `${p.name} is out of stock.`
          : `Maximum ${max === 0 ? (pl?.maxPerOrder ?? 0) : max} units allowed for ${p.name}. You have already added ${cart.filter((c) => c.productId === item.productId).reduce((s, c) => s + c.qty, 0)}.`
      return { ok: false, added: 0, maxAddable: max, message }
    }
    setCart((prev) => {
      const i = prev.findIndex(
        (c) => c.productId === item.productId && c.size === item.size && c.version === item.version
          && c.customName === item.customName && c.customNumber === item.customNumber)
      if (i >= 0) {
        const copy = [...prev]
        copy[i] = { ...copy[i], qty: copy[i].qty + qty }
        return copy
      }
      return [...prev, { ...item, qty }]
    })
    const message = max !== null && qty < item.qty
      ? `Only ${max} more unit(s) allowed for this product — added ${qty} of the requested ${item.qty}.`
      : undefined
    return { ok: true, added: qty, maxAddable: max, message }
  }

  const updateCartQty = (idx: number, qty: number) => {
    const item = cart[idx]
    if (!item) return { ok: false }
    const p = products.find((x) => x.id === item.productId)
    if (!p) return { ok: false }
    const max = maxAddableForProduct(p, cartCtx())
    // max = additional units addable; the absolute ceiling for this line is
    // what is already in the cart plus what may still be added (§25.2/§25.4).
    const absMax = max !== null ? Math.max(0, item.qty + max) : null
    const capped = absMax !== null ? Math.min(qty, absMax) : qty
    const safe = Math.max(0, Math.min(capped, qty))
    if (safe === item.qty) {
      return { ok: false, message: qty > item.qty && absMax !== null && item.qty >= absMax
        ? `Maximum ${absMax} units allowed for this product. You have already added ${item.qty}.`
        : undefined, max }
    }
    if (safe === 0) {
      setCart((prev) => prev.filter((_, i) => i !== idx))
      return { ok: true, max, message: 'Item removed — the product limit allows no units.' }
    }
    setCart((prev) => prev.map((c, i) => (i === idx ? { ...c, qty: safe } : c)))
    const message = qty > safe && absMax !== null
      ? `Maximum ${absMax} units allowed for this product — quantity adjusted to ${safe}.`
      : undefined
    return { ok: true, max, message }
  }
  const removeCartItem = (idx: number) => setCart((prev) => prev.filter((_, i) => i !== idx))
  const clearCart = () => setCart([])

  const cartCount = cart.reduce((s, c) => s + c.qty, 0)
  const cartSubtotal = cart.reduce((s, c) => {
    const p = products.find((x) => x.id === c.productId)
    if (!p) return s
    return s + lineTotal(p, c.size, c.version, c.qty, c.customName, c.customNumber, settings)
  }, 0)

  // ---------- wishlist ----------
  const toggleWishlist = (id: string) =>
    setWishlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  const inWishlist = (id: string) => wishlist.includes(id)

  // ---------- auth ----------
  /* Phase 5 de-demo — login history and activity logs record the client's REAL
     IP address, resolved once per session from the backend (`/api/client-info`,
     i.e. the server's view of the caller — no more browser-generated IPs). */
  const ipRef = useRef<string>('unresolved')
  useEffect(() => {
    fetch('/api/client-info').then((r) => r.json())
      .then((d) => { if (d?.ip) ipRef.current = String(d.ip) })
      .catch(() => { /* keep 'unresolved' — offline dev server */ })
  }, [])

  const login = (email: string, password: string, method: 'admin' | 'storefront' = 'storefront') => {
    const u = users.find((x) => x.email.toLowerCase() === email.toLowerCase().trim())
    if (!u) {
      setLoginHistory((prev) => [{ id: uid('lh-'), email, ts: new Date().toISOString(), ip: ipRef.current, ok: false, method }, ...prev].slice(0, 100))
      return { ok: false, error: 'No account found with this email.' }
    }
    if (u.password !== password) {
      setLoginHistory((prev) => [{ id: uid('lh-'), email: u.email, ts: new Date().toISOString(), ip: ipRef.current, ok: false, method }, ...prev].slice(0, 100))
      return { ok: false, error: 'Incorrect password.' }
    }
    setSessionId(u.id)
    setLoginHistory((prev) => [{ id: uid('lh-'), email: u.email, ts: new Date().toISOString(), ip: ipRef.current, ok: true, method }, ...prev].slice(0, 100))
    return { ok: true }
  }
  const register = (name: string, email: string, phone: string, password: string) => {
    if (users.some((x) => x.email.toLowerCase() === email.toLowerCase().trim()))
      return { ok: false, error: 'An account with this email already exists.' }
    const u: User = { id: uid('u-'), name, email: email.trim(), phone, password, role: 'customer', addresses: [], createdAt: new Date().toISOString() }
    setUsers((prev) => [...prev, u])
    setSessionId(u.id)
    return { ok: true }
  }
  const logout = () => { setSessionId(null); setServerSession(null) }
  /* Phase 5 — first-run bootstrap: when no accounts exist at all, the first
     /admin visitor creates the owning Super Admin and lands in the console. */
  const bootstrapAdmin = (name: string, email: string, password: string) => {
    if (users.length > 0) return { ok: false, error: 'Accounts already exist — sign in instead.' }
    if (!name.trim()) return { ok: false, error: 'Full name is required.' }
    if (!/\S+@\S+\.\S+/.test(email.trim())) return { ok: false, error: 'Enter a valid email address.' }
    if (password.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' }
    const u: User = {
      id: uid('u-'), name: name.trim(), email: email.trim(), phone: '', password,
      role: 'admin', adminRole: 'super_admin', adminStatus: 'active', addresses: [], createdAt: new Date().toISOString(),
    }
    setUsers((prev) => [...prev, u])
    setSessionId(u.id)
    setLogs((prev) => [{
      id: uid('l-'), ts: new Date().toISOString(), user: u.email, role: 'Super Admin', section: 'users',
      action: 'install.bootstrap', detail: 'Bootstrap Super Admin created — store owner account',
      target: u.email, severity: 'success', ip: ipRef.current,
    }, ...prev])
    return { ok: true }
  }
  const updateProfile = (patch: Partial<User>) =>
    setUsers((prev) => prev.map((u) => (u.id === sessionId ? { ...u, ...patch } : u)))
  const addUser = (u: User) => setUsers((prev) => [...prev, u])
  const updateUser = (id: string, patch: Partial<User>) =>
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)))
  const deleteUser = (id: string) => {
    setUsers((prev) => prev.filter((u) => u.id !== id))
    if (sessionId === id) setSessionId(null)
  }
  const addAddress = (a: Omit<Address, 'id'>) =>
    setUsers((prev) => prev.map((u) => (u.id === sessionId ? { ...u, addresses: [...u.addresses, { ...a, id: uid('a-') }] } : u)))
  const deleteAddress = (id: string) =>
    setUsers((prev) => prev.map((u) => (u.id === sessionId ? { ...u, addresses: u.addresses.filter((x) => x.id !== id) } : u)))
  const setDefaultAddress = (id: string) =>
    setUsers((prev) => prev.map((u) => (u.id === sessionId
      ? { ...u, addresses: u.addresses.map((x) => ({ ...x, isDefault: x.id === id })) } : u)))
  const changePassword = (current: string, next: string) => {
    if (!session) return { ok: false, error: 'Not signed in.' }
    if (session.password !== current) return { ok: false, error: 'Current password is incorrect.' }
    updateProfile({ password: next })
    return { ok: true }
  }

  // ---------- orders ----------
  const placeOrder = (o: Omit<Order, 'id' | 'timeline' | 'createdAt'>) => {
    const now = new Date().toISOString()
    const order: Order = {
      ...o,
      id: nextOrderId(),
      createdAt: now,
      invoiceNo: undefined,
      timeline: [{ status: 'Placed', ts: now }],
    }
    order.invoiceNo = 'ZT-INV-' + order.id.replace(/\D/g, '')
    if (o.notes) order.notes = o.notes
    setOrders((prev) => [order, ...prev])
    // decrement stock (demo)
    const decremented = products.map((p) => {
      const it = order.items.find((i) => i.productId === p.id)
      return it ? { ...p, stock: Math.max(0, p.stock - it.qty) } : p
    })
    persistProducts(decremented)
    return order
  }
  const setOrderStatus = (id: string, status: Order['status'], note?: string) =>
    setOrders((prev) => prev.map((o) => (o.id === id
      ? { ...o, status, timeline: [...o.timeline, { status, ts: new Date().toISOString(), note }] } : o)))
  const editOrder: Store['editOrder'] = (id, patch, note) =>
    setOrders((prev) => prev.map((o) => (o.id === id
      ? { ...o, ...patch, timeline: [...o.timeline, { status: o.status, ts: new Date().toISOString(), note }] } : o)))

  // ---------- coupons (Phase 4 — write-through) ----------
  const saveCoupon = async (c: Coupon) => {
    const isNew = !coupons.some((x) => x.id === c.id)
    const res = await adminSaveCoupon(c, isNew)
    if (res.ok && res.row) {
      const row = res.row
      setCoupons((prev) => (isNew ? [...prev, row] : prev.map((x) => (x.id === row.id ? row : x))))
      return { ok: true, persisted: res.reachable }
    }
    if (!res.ok) {
      return { ok: false, persisted: false, error: res.error }
    }
    /* offline — local fallback */
    setCoupons((prev) => (prev.some((x) => x.id === c.id) ? prev.map((x) => (x.id === c.id ? c : x)) : [...prev, c]))
    return { ok: true, persisted: false }
  }
  const deleteCoupon = async (id: string) => {
    const gone = coupons.find((x) => x.id === id)
    const res = gone ? await adminDeleteCoupon(gone.code) : null
    setCoupons((prev) => prev.filter((x) => x.id !== id))
    return { ok: true, persisted: res?.ok === true }
  }
  const validateCoupon = (code: string, subtotal: number) => {
    const c = coupons.find((x) => x.code.toUpperCase() === code.toUpperCase().trim())
    if (!c || !c.active) return { ok: false, error: 'Invalid or expired code.' }
    if (subtotal < c.minOrder) return { ok: false, error: `Minimum order ৳${c.minOrder.toLocaleString('en-IN')} required.` }
    return { ok: true, coupon: c }
  }
  const applyCouponUse = (code: string) =>
    setCoupons((prev) => prev.map((x) => (x.code === code ? { ...x, uses: x.uses + 1 } : x)))
  /* § Phase 1 — the applied coupon lives in the store (localStorage-backed) so it
     survives navigation and reloads; Cart/Checkout just render from it. */
  const applyCouponToCart = (code: string, subtotal: number) => {
    const r = validateCoupon(code, subtotal)
    if (r.ok && r.coupon) setAppliedCoupon({ code: r.coupon.code, kind: r.coupon.kind, value: r.coupon.value })
    return r
  }
  const removeCoupon = () => setAppliedCoupon(null)

  // ---------- reviews (Phase 4 — hydrated; writes persist too) ----------
  const addReview = (r: Omit<Review, 'id' | 'date'>) => {
    const optimistic: Review = { ...r, id: uid('r-'), date: new Date().toISOString().slice(0, 10) }
    setReviews((prev) => [optimistic, ...prev])
    /* the server row is canonical (id 'r'+pk) — swap it in when it lands; on
       failure the optimistic review stays (offline demo behaviour). */
    serverAddReview(r).then((saved) => {
      if (saved) setReviews((prev) => prev.map((x) => (x.id === optimistic.id ? saved : x)))
    }).catch(() => { /* keep optimistic row */ })
  }
  const deleteReview = (id: string) => {
    setReviews((prev) => prev.filter((x) => x.id !== id))
    setReviewsHidden((prev) => prev.filter((x) => x !== id))
    serverDeleteReview(id).catch(() => { /* already removed locally */ })
  }
  const setReviewVisible = (id: string, visible: boolean) =>
    setReviewsHidden((prev) => (visible ? prev.filter((x) => x !== id) : [...prev, id]))

  // ---------- newsletter ----------
  const subscribeNewsletter = (email: string) => {
    if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, error: 'Enter a valid email address.' }
    if (newsletter.some((x) => x.email === email.toLowerCase())) return { ok: false, error: 'You are already subscribed.' }
    setNewsletter((prev) => [...prev, { id: uid('n-'), email: email.toLowerCase(), ts: new Date().toISOString().slice(0, 10) }])
    return { ok: true }
  }
  const removeNewsletter = (id: string) => setNewsletter((prev) => prev.filter((x) => x.id !== id))

  // ---------- banners (Phase 4 — write-through) ----------
  const saveBanner = async (b: Banner) => {
    const isNew = !banners.some((x) => x.id === b.id)
    const res = await adminSaveBanner(b, isNew)
    if (res.ok && res.row) {
      const row = res.row
      setBanners((prev) => (isNew ? [...prev, row] : prev.map((x) => (x.id === row.id ? row : x))))
      return { ok: true, persisted: res.reachable }
    }
    if (!res.ok) {
      return { ok: false, persisted: false, error: res.error }
    }
    /* offline — local fallback */
    setBanners((prev) => (prev.some((x) => x.id === b.id) ? prev.map((x) => (x.id === b.id ? b : x)) : [...prev, b]))
    return { ok: true, persisted: false }
  }
  const deleteBanner = async (id: string) => {
    const res = await adminDeleteBanner(id)
    setBanners((prev) => prev.filter((x) => x.id !== id))
    return { ok: true, persisted: res?.ok === true }
  }

  // ---------- dynamic storefront content (Phase 3) ----------
  const saveNavLink = (l: NavLinkT) =>
    setNavLinks((prev) => (prev.some((x) => x.id === l.id) ? prev.map((x) => (x.id === l.id ? l : x)) : [...prev, l]))
  const deleteNavLink = (id: string) => setNavLinks((prev) => prev.filter((x) => x.id !== id))
  const moveNavLink = (id: string, dir: -1 | 1) =>
    setNavLinks((prev) => {
      const i = prev.findIndex((x) => x.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= prev.length) return prev
      const copy = [...prev]
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
      return copy
    })
  const saveMotto = (m: Motto) =>
    setMottos((prev) => (prev.some((x) => x.id === m.id) ? prev.map((x) => (x.id === m.id ? m : x)) : [...prev, m]))
  const deleteMotto = (id: string) => setMottos((prev) => prev.filter((x) => x.id !== id))
  const saveHomeSection = (s: HomeSection) =>
    setHomeSections((prev) => prev.map((x) => (x.id === s.id ? s : x)))
  const moveHomeSection = (id: string, dir: -1 | 1) =>
    setHomeSections((prev) => {
      const i = prev.findIndex((x) => x.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= prev.length) return prev
      const copy = [...prev]
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
      return copy
    })
  const saveShipZone = (z: ShipZone) =>
    setShipZones((prev) => (prev.some((x) => x.id === z.id) ? prev.map((x) => (x.id === z.id ? z : x)) : [...prev, z]))
  const deleteShipZone = (id: string) => setShipZones((prev) => prev.filter((x) => x.id !== id))

  // ---------- logs (Activity log 2.0) ----------
  // Auto-captures actor context (user, role, section, real client IP) so call
  // sites only pass what is specific to the action: `addLog(action, detail,
  // { target, severity, changes, meta })`. Section derives from the action
  // prefix. Old localStorage entries without the new fields keep rendering.
  const addLog = (action: string, detail: string, extra?: Partial<Omit<LogEntry, 'id' | 'ts' | 'user' | 'action' | 'detail'>>) =>
    setLogs((prev) => [{
      id: uid('l-'),
      ts: new Date().toISOString(),
      user: session?.email ?? 'system',
      role: roleLabelOf(adminRole),
      action,
      detail,
      section: LOG_ACTION_SECTIONS.find(([re]) => re.test(action))?.[1],
      ip: ipRef.current,
      ...extra,
    }, ...prev].slice(0, 200))
  const clearLogs = () => setLogs([])

  // ---------- login history (Phase 4) ----------
  const recordLogin = (email: string, ok: boolean, method: 'admin' | 'storefront') =>
    setLoginHistory((prev) => [{ id: uid('lh-'), email, ts: new Date().toISOString(), ip: ipRef.current, ok, method }, ...prev].slice(0, 100))
  const clearLoginHistory = () => setLoginHistory([])

  // ---------- recently viewed ----------
  const pushRecent = (id: string) =>
    setRecent((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, 8))

  // ---------- admin rbac (Phase 4 — live granular permissions + custom roles) ----------
  const adminRole: string = session?.role === 'admin'
    ? (session.adminRole ?? 'super_admin')
    : 'viewer'
  const roleLabelOf = (id: string): string => {
    const custom = customRoles.find((r) => r.id === id)
    if (custom) return custom.label
    return ROLE_PERMISSIONS[id as AdminRole] ? (ADMIN_ROLES.find((r) => r.id === id)?.label ?? 'Admin') : 'Custom role'
  }
  const canAccess = (section: AdminSection) => {
    if (adminRole === 'super_admin') return true
    const custom = customRoles.find((r) => r.id === adminRole)
    if (custom) return custom.permissions.includes(section)
    return permissions[adminRole as AdminRole]?.includes(section) ?? false
  }
  const updateRolePermissions = (role: AdminRole, sections: AdminSection[]) =>
    setPermissions((prev) => ({ ...prev, [role]: sections }))
  const resetPermissions = () => {
    localStorage.removeItem(LS.permissions)
    setPermissions({ ...ROLE_PERMISSIONS })
  }
  const saveCustomRole = (r: CustomRole) =>
    setCustomRoles((prev) => (prev.some((x) => x.id === r.id) ? prev.map((x) => (x.id === r.id ? r : x)) : [...prev, r]))
  const deleteCustomRole = (id: string) => {
    setCustomRoles((prev) => prev.filter((x) => x.id !== id))
    // reassign members of the removed role to viewer so nobody is orphaned
    setUsers((prev) => prev.map((u) => (u.adminRole === id ? { ...u, adminRole: 'viewer' } : u)))
  }

  const value: Store = {
    products, categories, upsertProduct, deleteProduct, resetProducts, renameTeam, productBySlugOrId,
    settings, updateSettings,
    limits, updateLimits, productLimits, setProductLimit, customerLimits, setCustomerLimit, resetLimits,
    cart, addToCart, updateCartQty, removeCartItem, clearCart, cartCount, cartSubtotal,
    wishlist, toggleWishlist, inWishlist,
    users, session, login, register, bootstrapAdmin, logout, syncServerUser, updateProfile, addUser, updateUser, deleteUser,
    addAddress, deleteAddress, setDefaultAddress, changePassword,
    adminRole, canAccess,
    permissions, updateRolePermissions, resetPermissions, customRoles, saveCustomRole, deleteCustomRole, roleLabelOf,
    orders, placeOrder, setOrderStatus, editOrder,
    coupons, saveCoupon, deleteCoupon, validateCoupon, applyCouponUse,
    appliedCoupon, applyCouponToCart, removeCoupon,
    reviews: reviews.filter((r) => !reviewsHidden.includes(r.id)),
    allReviews: reviews,
    hiddenReviewIds: reviewsHidden,
    addReview, deleteReview, setReviewVisible,
    newsletter, subscribeNewsletter, removeNewsletter,
    banners, saveBanner, deleteBanner,
    navLinks, saveNavLink, deleteNavLink, moveNavLink,
    mottos, saveMotto, deleteMotto,
    homeSections, saveHomeSection, moveHomeSection,
    shipZones, saveShipZone, deleteShipZone,
    logs, addLog, clearLogs,
    loginHistory, recordLogin, clearLoginHistory,
    toasts, toast,
    recent, pushRecent,
    adminUnlocked, unlockAdmin: () => setAdminUnlocked(true),
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}

export type { Category, Product }
