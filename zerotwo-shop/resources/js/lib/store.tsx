/* eslint-disable react-hooks/rules-of-hooks */
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type {
  Product, User, CartItem, Order, Coupon, Settings, Review, Banner, LogEntry, Address, Category, AdminRole, AdminSection,
  ProductLimit, CustomerLimitOverride, PurchaseLimitsConfig,
} from './types'
import {
  PRODUCTS, SEED_REVIEWS, SEED_COUPONS, SEED_SETTINGS, SEED_BANNERS, SEED_USERS, SEED_ORDERS, SEED_LOGS, ROLE_PERMISSIONS,
  SEED_LIMITS, SEED_PRODUCT_LIMITS,
} from './data'
import { uid, nextOrderId, lineTotal } from './utils'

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
  addToCart: (item: CartItem) => void
  updateCartQty: (idx: number, qty: number) => void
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
  login: (email: string, password: string) => { ok: boolean; error?: string }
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
  // admin rbac
  adminRole: AdminRole
  canAccess: (section: AdminSection) => boolean
  // orders
  orders: Order[]
  placeOrder: (o: Omit<Order, 'id' | 'timeline' | 'createdAt'>) => Order
  setOrderStatus: (id: string, status: Order['status'], note?: string) => void
  // coupons
  coupons: Coupon[]
  saveCoupon: (c: Coupon) => void
  deleteCoupon: (id: string) => void
  validateCoupon: (code: string, subtotal: number) => { ok: boolean; error?: string; coupon?: Coupon }
  applyCouponUse: (code: string) => void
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
  // logs
  logs: LogEntry[]
  addLog: (action: string, detail: string) => void
  clearLogs: () => void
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
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = load<Record<string, Product> | null>(LS.products, null)
    if (!saved) return PRODUCTS
    return PRODUCTS.map((p) => (saved[p.id] ? { ...p, ...saved[p.id] } : p)).concat(
      Object.values(saved).filter((s) => !PRODUCTS.some((p) => p.id === s.id)).map((s) => ({ ...s })),
    )
  })
  const [settings, setSettings] = useState<Settings>(() => ({ ...SEED_SETTINGS, ...load(LS.settings, {}) }))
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
  const [reviews, setReviews] = useState<Review[]>(() => load(LS.reviews, SEED_REVIEWS))
  const [reviewsHidden, setReviewsHidden] = useState<string[]>(() => load(LS.reviewsHidden, []))
  const [newsletter, setNewsletter] = useState<{ id: string; email: string; ts: string }[]>(() =>
    load(LS.newsletter, [
      { id: 'n1', email: 'fan1@example.com', ts: '2025-11-02' },
      { id: 'n2', email: 'tigerfan@example.com', ts: '2025-11-19' },
      { id: 'n3', email: 'ultras@example.com', ts: '2025-12-05' },
    ]))
  const [banners, setBanners] = useState<Banner[]>(() => load(LS.banners, SEED_BANNERS))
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
  useEffect(() => save(LS.reviews, reviews), [reviews])
  useEffect(() => save(LS.reviewsHidden, reviewsHidden), [reviewsHidden])
  useEffect(() => save(LS.newsletter, newsletter), [newsletter])
  useEffect(() => save(LS.banners, banners), [banners])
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
    persistProducts(products.some((x) => x.id === p.id) ? products.map((x) => (x.id === p.id ? p : x)) : [...products, p])
    addLog(p ? 'product.update' : 'product.create', `${p.name}`)
  }
  const deleteProduct = (id: string) => {
    persistProducts(products.filter((p) => p.id !== id))
    setProductLimits((prev) => {
      if (!prev[id]) return prev
      const copy = { ...prev }
      delete copy[id]
      return copy
    })
    addLog('product.delete', id)
  }
  const resetProducts = () => {
    localStorage.removeItem(LS.products)
    setProducts(PRODUCTS)
    addLog('catalog.reset', 'Restored original demo catalog')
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
    addLog('limits.reset', 'Cart & purchase limits restored to demo defaults')
  }

  // ---------- cart ----------
  const addToCart = (item: CartItem) => {
    setCart((prev) => {
      const i = prev.findIndex(
        (c) => c.productId === item.productId && c.size === item.size && c.version === item.version
          && c.customName === item.customName && c.customNumber === item.customNumber)
      if (i >= 0) {
        const copy = [...prev]
        copy[i] = { ...copy[i], qty: copy[i].qty + item.qty }
        return copy
      }
      return [...prev, item]
    })
  }
  const updateCartQty = (idx: number, qty: number) =>
    setCart((prev) => prev.map((c, i) => (i === idx ? { ...c, qty: Math.max(1, Math.min(10, qty)) } : c)))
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
  const login = (email: string, password: string) => {
    const u = users.find((x) => x.email.toLowerCase() === email.toLowerCase().trim())
    if (!u) return { ok: false, error: 'No account found with this email.' }
    if (u.password !== password) return { ok: false, error: 'Incorrect password.' }
    setSessionId(u.id)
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
      timeline: [{ status: 'Placed', ts: now }],
    }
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

  // ---------- logs ----------
  const addLog = (action: string, detail: string) =>
    setLogs((prev) => [{ id: uid('l-'), ts: new Date().toISOString(), user: session?.email ?? 'admin@zerotwoshop.com', action, detail }, ...prev].slice(0, 200))
  const clearLogs = () => setLogs([])

  // ---------- recently viewed ----------
  const pushRecent = (id: string) =>
    setRecent((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, 8))

  // ---------- admin rbac ----------
  const adminRole: AdminRole = session?.role === 'admin'
    ? (session.adminRole ?? 'super_admin')
    : 'viewer'
  const canAccess = (section: AdminSection) => ROLE_PERMISSIONS[adminRole]?.includes(section) ?? false

  const value: Store = {
    products, upsertProduct, deleteProduct, resetProducts, productBySlugOrId,
    settings, updateSettings,
    limits, updateLimits, productLimits, setProductLimit, customerLimits, setCustomerLimit, resetLimits,
    cart, addToCart, updateCartQty, removeCartItem, clearCart, cartCount, cartSubtotal,
    wishlist, toggleWishlist, inWishlist,
    users, session, login, register, logout, updateProfile, addUser, updateUser, deleteUser,
    addAddress, deleteAddress, setDefaultAddress, changePassword,
    adminRole, canAccess,
    orders, placeOrder, setOrderStatus,
    coupons, saveCoupon, deleteCoupon, validateCoupon, applyCouponUse,
    reviews: reviews.filter((r) => !reviewsHidden.includes(r.id)),
    allReviews: reviews,
    hiddenReviewIds: reviewsHidden,
    addReview, deleteReview, setReviewVisible,
    newsletter, subscribeNewsletter, removeNewsletter,
    banners, saveBanner, deleteBanner,
    logs, addLog, clearLogs,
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
