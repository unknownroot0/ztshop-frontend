/* eslint-disable react-hooks/rules-of-hooks */
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type {
  Product, User, CartItem, Order, OrderItem, Coupon, Settings, Review, Banner, LogEntry, Address, Category, AdminRole, AdminSection,
  AppliedCoupon,
  ProductLimit, CustomerLimitOverride, PurchaseLimitsConfig, NavLinkT, Motto, HomeSection, ShipZone,
  CustomRole, PermissionMatrix, LoginEvent, BackupDestination, BackupJob, BackupRun, BackupLimits,
} from './types'
import {
  PRODUCTS, SEED_REVIEWS, SEED_COUPONS, SEED_SETTINGS, SEED_BANNERS, SEED_USERS, SEED_ORDERS, SEED_LOGS, ROLE_PERMISSIONS,
  SEED_LIMITS, SEED_PRODUCT_LIMITS, SEED_NAV_LINKS, SEED_MOTTOS, SEED_HOME_SECTIONS, SEED_SHIP_ZONES,
  SEED_LOGIN_HISTORY, SEED_BACKUP_DESTINATIONS, SEED_BACKUP_JOBS, SEED_BACKUP_RUNS, SEED_BACKUP_LIMITS, ADMIN_ROLES,
} from './data'
import { uid, nextOrderId, lineTotal } from './utils'
import { maxAddableForProduct, type AddResult } from './cartRules'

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
  [/^admin\.|^user\.|^permissions\.|^role\./, 'users'],
  [/^backup/, 'backups'],
]

export interface Toast { id: string; msg: string; kind: 'ok' | 'warn' | 'info' }

interface Store {
  // catalog
  products: Product[]
  upsertProduct: (p: Product) => void
  deleteProduct: (id: string) => void
  resetProducts: () => void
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
  logout: () => void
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
  saveCoupon: (c: Coupon) => void
  deleteCoupon: (id: string) => void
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
  saveBanner: (b: Banner) => void
  deleteBanner: (id: string) => void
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
  // backup management (Phase 4 — simulated in browser state)
  backupDestinations: BackupDestination[]
  saveBackupDestination: (d: BackupDestination) => void
  deleteBackupDestination: (id: string) => void
  testBackupDestination: (id: string) => void
  backupJobs: BackupJob[]
  saveBackupJob: (j: BackupJob) => void
  deleteBackupJob: (id: string) => void
  runBackup: (jobId: string) => void
  backupRuns: BackupRun[]
  backupLimits: BackupLimits
  updateBackupLimits: (patch: Partial<BackupLimits>) => void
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
  products: 'zt_products', settings: 'zt_settings', cart: 'zt_cart', wishlist: 'zt_wishlist',
  users: 'zt_users', session: 'zt_session', orders: 'zt_orders', coupons: 'zt_coupons',
  reviews: 'zt_reviews', newsletter: 'zt_newsletter', banners: 'zt_banners', logs: 'zt_logs',
  adminUnlocked: 'zt_admin_unlocked', reviewsHidden: 'zt_reviews_hidden', recent: 'zt_recent',
  limits: 'zt_limits', productLimits: 'zt_plimits', customerLimits: 'zt_climits',
  navLinks: 'zt_nav', mottos: 'zt_mottos', homeSections: 'zt_home_sections', shipZones: 'zt_ship_zones',
  permissions: 'zt_permissions', customRoles: 'zt_roles', loginHistory: 'zt_login_history',
  backupDestinations: 'zt_backup_dests', backupJobs: 'zt_backup_jobs', backupRuns: 'zt_backup_runs', backupLimits: 'zt_backup_limits',
  coupon: 'zt_coupon',
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = load<Record<string, Product> | null>(LS.products, null)
    if (!saved) return PRODUCTS
    return PRODUCTS.map((p) => (saved[p.id] ? { ...p, ...saved[p.id] } : p)).concat(
      Object.values(saved).filter((s) => !PRODUCTS.some((p) => p.id === s.id)).map((s) => ({ ...s })),
    )
  })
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
  const [users, setUsers] = useState<User[]>(() => load(LS.users, SEED_USERS))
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
  const [loginHistory, setLoginHistory] = useState<LoginEvent[]>(() => load(LS.loginHistory, SEED_LOGIN_HISTORY))
  const [backupDestinations, setBackupDestinations] = useState<BackupDestination[]>(() => load(LS.backupDestinations, SEED_BACKUP_DESTINATIONS))
  const [backupJobs, setBackupJobs] = useState<BackupJob[]>(() => load(LS.backupJobs, SEED_BACKUP_JOBS))
  const [backupRuns, setBackupRuns] = useState<BackupRun[]>(() => load(LS.backupRuns, SEED_BACKUP_RUNS))
  const [backupLimits, setBackupLimits] = useState<BackupLimits>(() => load(LS.backupLimits, SEED_BACKUP_LIMITS))
  const [logs, setLogs] = useState<LogEntry[]>(() => load(LS.logs, SEED_LOGS))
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
  useEffect(() => save(LS.backupDestinations, backupDestinations), [backupDestinations])
  useEffect(() => save(LS.backupJobs, backupJobs), [backupJobs])
  useEffect(() => save(LS.backupRuns, backupRuns), [backupRuns])
  useEffect(() => save(LS.backupLimits, backupLimits), [backupLimits])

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

  const session = useMemo(() => users.find((u) => u.id === sessionId) ?? null, [users, sessionId])

  const updateSettings = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }))

  // ---------- catalog ----------
  const persistProducts = (list: Product[]) => {
    setProducts(list)
    const map: Record<string, Product> = {}
    for (const p of list) map[p.id] = p
    save(LS.products, map)
  }
  const upsertProduct = (p: Product) => {
    const isNew = !products.some((x) => x.id === p.id)
    persistProducts(isNew ? [...products, p] : products.map((x) => (x.id === p.id ? p : x)))
    addLog(isNew ? 'product.create' : 'product.update', isNew ? `Created ${p.name}` : `Updated ${p.name}`, { target: p.name, severity: isNew ? 'success' : 'info' })
  }
  const deleteProduct = (id: string) => {
    const gone = products.find((p) => p.id === id)
    persistProducts(products.filter((p) => p.id !== id))
    setProductLimits((prev) => {
      if (!prev[id]) return prev
      const copy = { ...prev }
      delete copy[id]
      return copy
    })
    addLog('product.delete', `Deleted ${gone?.name ?? id}`, { target: gone?.name ?? id, severity: 'critical' })
  }
  const resetProducts = () => {
    localStorage.removeItem(LS.products)
    setProducts(PRODUCTS)
    addLog('catalog.reset', 'Restored original demo catalog — all catalog edits discarded', { severity: 'critical' })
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
  const simIp = () => `103.${Math.floor(Math.random() * 200 + 20)}.${Math.floor(Math.random() * 240 + 10)}.${Math.floor(Math.random() * 240 + 10)}`

  const login = (email: string, password: string, method: 'admin' | 'storefront' = 'storefront') => {
    const u = users.find((x) => x.email.toLowerCase() === email.toLowerCase().trim())
    if (!u) {
      setLoginHistory((prev) => [{ id: uid('lh-'), email, ts: new Date().toISOString(), ip: simIp(), ok: false, method }, ...prev].slice(0, 100))
      return { ok: false, error: 'No account found with this email.' }
    }
    if (u.password !== password) {
      setLoginHistory((prev) => [{ id: uid('lh-'), email: u.email, ts: new Date().toISOString(), ip: simIp(), ok: false, method }, ...prev].slice(0, 100))
      return { ok: false, error: 'Incorrect password.' }
    }
    setSessionId(u.id)
    setLoginHistory((prev) => [{ id: uid('lh-'), email: u.email, ts: new Date().toISOString(), ip: simIp(), ok: true, method }, ...prev].slice(0, 100))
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
  const logout = () => setSessionId(null)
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

  // ---------- coupons ----------
  const saveCoupon = (c: Coupon) =>
    setCoupons((prev) => (prev.some((x) => x.id === c.id) ? prev.map((x) => (x.id === c.id ? c : x)) : [...prev, c]))
  const deleteCoupon = (id: string) => setCoupons((prev) => prev.filter((x) => x.id !== id))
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

  // ---------- reviews ----------
  const addReview = (r: Omit<Review, 'id' | 'date'>) =>
    setReviews((prev) => [{ ...r, id: uid('r-'), date: new Date().toISOString().slice(0, 10) }, ...prev])
  const deleteReview = (id: string) => {
    setReviews((prev) => prev.filter((x) => x.id !== id))
    setReviewsHidden((prev) => prev.filter((x) => x !== id))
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

  // ---------- banners ----------
  const saveBanner = (b: Banner) =>
    setBanners((prev) => (prev.some((x) => x.id === b.id) ? prev.map((x) => (x.id === b.id ? b : x)) : [...prev, b]))
  const deleteBanner = (id: string) => setBanners((prev) => prev.filter((x) => x.id !== id))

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
  // Auto-captures actor context (user, role, section, simulated IP) so call
  // sites only pass what is specific to the action: `addLog(action, detail,
  // { target, severity, changes, meta })`. Section derives from the action
  // prefix. Old localStorage entries without the new fields keep rendering.
  const addLog = (action: string, detail: string, extra?: Partial<Omit<LogEntry, 'id' | 'ts' | 'user' | 'action' | 'detail'>>) =>
    setLogs((prev) => [{
      id: uid('l-'),
      ts: new Date().toISOString(),
      user: session?.email ?? 'admin@zerotwoshop.com',
      role: roleLabelOf(adminRole),
      action,
      detail,
      section: LOG_ACTION_SECTIONS.find(([re]) => re.test(action))?.[1],
      ip: simIp(),
      ...extra,
    }, ...prev].slice(0, 200))
  const clearLogs = () => setLogs([])

  // ---------- login history (Phase 4) ----------
  const recordLogin = (email: string, ok: boolean, method: 'admin' | 'storefront') =>
    setLoginHistory((prev) => [{ id: uid('lh-'), email, ts: new Date().toISOString(), ip: simIp(), ok, method }, ...prev].slice(0, 100))
  const clearLoginHistory = () => setLoginHistory([])

  // ---------- backup management (Phase 4, simulated) ----------
  const saveBackupDestination = (d: BackupDestination) =>
    setBackupDestinations((prev) => (prev.some((x) => x.id === d.id) ? prev.map((x) => (x.id === d.id ? d : x)) : [...prev, d]))
  const deleteBackupDestination = (id: string) => {
    setBackupDestinations((prev) => prev.filter((x) => x.id !== id))
    setBackupJobs((prev) => prev.map((j) => (j.destinationId === id ? { ...j, destinationId: '', active: false } : j)))
  }
  const testBackupDestination = (id: string) =>
    setBackupDestinations((prev) => prev.map((d) => (d.id === id ? { ...d, lastTestOk: true, lastTestAt: new Date().toISOString() } : d)))
  const saveBackupJob = (j: BackupJob) =>
    setBackupJobs((prev) => (prev.some((x) => x.id === j.id) ? prev.map((x) => (x.id === j.id ? j : x)) : [...prev, j]))
  const deleteBackupJob = (id: string) => {
    setBackupJobs((prev) => prev.filter((x) => x.id !== id))
    setBackupRuns((prev) => prev.filter((r) => r.jobId !== id))
  }
  const runBackup = (jobId: string) => {
    const job = backupJobs.find((j) => j.id === jobId)
    const dest = backupDestinations.find((d) => d.id === job?.destinationId)
    if (!job || !dest) return
    const base = job.scope === 'database' ? 13.4 : job.scope === 'media' ? 86 : 118
    const type: BackupRun['type'] = job.incremental ? 'incremental' : 'full'
    const size = Math.round((job.incremental ? base * 0.18 : base) * (job.compression === 'gzip' ? 0.42 : 1) * 10) / 10
    const run: BackupRun = {
      id: uid('br-'), jobId: job.id, jobName: job.name, startedAt: new Date().toISOString(),
      sizeMb: size, type, result: 'ok', destination: dest.name,
    }
    setBackupRuns((prev) => [run, ...prev].slice(0, 50))
    setBackupJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, lastRunAt: run.startedAt, lastResult: 'ok' } : j)))
    addLog('backup.run', `${job.name} → ${dest.name} (${type}, ${size} MB)`, { target: job.name, severity: 'success', meta: { destination: dest.name, type, sizeMb: size, scope: job.scope } })
  }
  const updateBackupLimits = (patch: Partial<BackupLimits>) => setBackupLimits((prev) => ({ ...prev, ...patch }))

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
    products, upsertProduct, deleteProduct, resetProducts, productBySlugOrId,
    settings, updateSettings,
    limits, updateLimits, productLimits, setProductLimit, customerLimits, setCustomerLimit, resetLimits,
    cart, addToCart, updateCartQty, removeCartItem, clearCart, cartCount, cartSubtotal,
    wishlist, toggleWishlist, inWishlist,
    users, session, login, register, logout, updateProfile, addUser, updateUser, deleteUser,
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
    backupDestinations, saveBackupDestination, deleteBackupDestination, testBackupDestination,
    backupJobs, saveBackupJob, deleteBackupJob, runBackup,
    backupRuns, backupLimits, updateBackupLimits,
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
