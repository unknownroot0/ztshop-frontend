/* Phase 4 — storefront API client for the real data layer.
 *
 * The §25.4 rules engine runs server-side now (app/Services/CartRules.php);
 * client-side checks remain the instant-feedback layer. Every helper returns
 * `null` on network failure so screens can fall back to the pure-demo flow
 * (e.g. static previews) without breaking.
 */
import type { Banner, Coupon, Product, Review, Settings, ShipZone, PurchaseLimitsConfig, ProductLimit } from './types'
import type { CartItem, Order } from './types'
import type { CartViolation } from './cartRules'

function readXsrf(): string {
  const m = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/)
  return m ? decodeURIComponent(m[1]) : ''
}

async function jsonFetch(url: string, method: string, body?: unknown): Promise<unknown | null> {
  try {
    const res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(method !== 'GET' ? { 'X-XSRF-TOKEN': readXsrf() } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
    return await res.json()
  } catch {
    return null // API unreachable — caller falls back to the demo path
  }
}

export interface CartVerdict {
  ok: boolean
  violations: CartViolation[]
}

/** POST /api/cart/validate — the authoritative §25.4 verdict from the server. */
export async function serverValidateCart(cart: CartItem[]): Promise<CartVerdict | null> {
  const r = await jsonFetch('/api/cart/validate', 'POST', { cart }) as CartVerdict | null
  return r && typeof r.ok === 'boolean' ? r : null
}

/** POST /api/cart/items — server-enforced add (AddResult parity). */
export async function serverAddToCart(item: {
  productId: string; size?: string | null; version?: string | null; qty: number;
  customName?: string | null; customNumber?: string | null;
}): Promise<{ ok: boolean; added?: number; maxAddable?: number | null; message?: string } | null> {
  return await jsonFetch('/api/cart/items', 'POST', item) as never
}

export interface ServerOrderResult {
  ok: boolean
  order?: Order
  error?: string
  violations?: CartViolation[]
}

export interface PlaceOrderPayload {
  email: string
  items: { productId: string; size?: string; version?: string; qty: number; customName?: string; customNumber?: string }[]
  address: { name: string; phone: string; line1: string; area: string; city: string; postcode?: string }
  payment: string
  coupon?: string
  notes?: string
  zone?: string
}

/** POST /api/orders — server-side placement (§25.4 re-validated authoritatively). */
export async function serverPlaceOrder(payload: PlaceOrderPayload): Promise<ServerOrderResult | null> {
  const r = await jsonFetch('/api/orders', 'POST', payload) as ServerOrderResult | null
  return r && typeof r.ok === 'boolean' ? r : null
}

/* ---------------- catalog hydration (Phase 4 — DB-backed catalog) ---------------- */

export interface CategoryInfo {
  id: string
  name: string
  tagline: string
}

/** GET /api/catalog — everything the client store boots from, from the DB. */
export interface CatalogPayload {
  ok: boolean
  categories: CategoryInfo[]
  products: Product[]
  productLimits: Record<string, ProductLimit>
  limits: PurchaseLimitsConfig
  coupons: Coupon[]
  banners: Banner[]
  reviews: Review[]
  shipZones: ShipZone[]
  pricing: Partial<Settings>
  currency?: string
}

export async function fetchCatalog(): Promise<CatalogPayload | null> {
  const r = await jsonFetch('/api/catalog', 'GET') as CatalogPayload | null
  return r && r.ok && Array.isArray(r.products) ? r : null
}

/* ---------------- admin CRUD (Phase 4 — writes go to the controllers) ---------------- */

export interface AdminWriteResult<T> {
  ok: boolean
  /** The canonical server row (present on success). */
  row?: T
  /** Server validation message, when rejected. */
  error?: string
  /** HTTP status (0-ish when unreachable → callers fall back locally). */
  reachable: boolean
}

const ERR = (r: unknown): string => {
  const e = r as { error?: string; message?: string }
  return e?.error ?? e?.message ?? 'The store rejected this change.'
}

/** POST/PATCH /api/admin/products — `isNew` picks the verb. */
export async function adminSaveProduct(p: Product, isNew: boolean): Promise<AdminWriteResult<Product>> {
  const body = { ...p, images: p.images ?? null } as Record<string, unknown>
  const r = isNew
    ? await jsonFetch('/api/admin/products', 'POST', body)
    : await jsonFetch(`/api/admin/products/${encodeURIComponent(p.slug)}`, 'PATCH', body)
  if (r === null) return { ok: true, row: p, reachable: false } // offline — caller keeps the local write
  const res = r as { ok?: boolean; product?: Product; error?: string; message?: string }
  return res.ok && res.product
    ? { ok: true, row: res.product, reachable: true }
    : { ok: false, error: ERR(res), reachable: true }
}

export async function adminDeleteProduct(slug: string): Promise<{ ok: boolean; reachable: boolean } | null> {
  const r = await jsonFetch(`/api/admin/products/${encodeURIComponent(slug)}`, 'DELETE')
  if (r === null) return null
  return { ok: Boolean((r as { ok?: boolean }).ok), reachable: true }
}

/** POST /api/admin/catalog/rename-team — server propagates to every product. */
export async function adminRenameTeam(from: string, to: string): Promise<{ ok: boolean; updated?: number; error?: string } | null> {
  const r = await jsonFetch('/api/admin/catalog/rename-team', 'POST', { from, to })
  if (r === null) return null
  const res = r as { ok?: boolean; updated?: number; error?: string; message?: string }
  return { ok: Boolean(res.ok), updated: res.updated, error: res.ok ? undefined : ERR(res) }
}

/** POST /api/admin/catalog/reset — restore the shipped demo catalog; returns the refreshed payload. */
export async function adminResetCatalog(): Promise<CatalogPayload | null> {
  const r = await jsonFetch('/api/admin/catalog/reset', 'POST', {}) as (CatalogPayload & { ok?: boolean }) | null
  return r && r.ok && Array.isArray(r.products) ? r : null
}

export async function adminSaveCoupon(c: Coupon, isNew: boolean): Promise<AdminWriteResult<Coupon>> {
  const r = isNew
    ? await jsonFetch('/api/admin/coupons', 'POST', c)
    : await jsonFetch(`/api/admin/coupons/${encodeURIComponent(c.code)}`, 'PATCH', c)
  if (r === null) return { ok: true, row: c, reachable: false }
  const res = r as { ok?: boolean; coupon?: Coupon; error?: string; message?: string }
  return res.ok && res.coupon
    ? { ok: true, row: res.coupon, reachable: true }
    : { ok: false, error: ERR(res), reachable: true }
}

export async function adminDeleteCoupon(code: string): Promise<{ ok: boolean; reachable: boolean } | null> {
  const r = await jsonFetch(`/api/admin/coupons/${encodeURIComponent(code)}`, 'DELETE')
  if (r === null) return null
  return { ok: Boolean((r as { ok?: boolean }).ok), reachable: true }
}

export async function adminSaveBanner(b: Banner, isNew: boolean): Promise<AdminWriteResult<Banner>> {
  const r = isNew
    ? await jsonFetch('/api/admin/banners', 'POST', b)
    : await jsonFetch(`/api/admin/banners/${encodeURIComponent(b.id.replace(/^b/, ''))}`, 'PATCH', b)
  if (r === null) return { ok: true, row: b, reachable: false }
  const res = r as { ok?: boolean; banner?: Banner; error?: string; message?: string }
  return res.ok && res.banner
    ? { ok: true, row: res.banner, reachable: true }
    : { ok: false, error: ERR(res), reachable: true }
}

export async function adminDeleteBanner(id: string): Promise<{ ok: boolean; reachable: boolean } | null> {
  const r = await jsonFetch(`/api/admin/banners/${encodeURIComponent(id.replace(/^b/, ''))}`, 'DELETE')
  if (r === null) return null
  return { ok: Boolean((r as { ok?: boolean }).ok), reachable: true }
}

/* ---------------- storefront reviews (writes persist too) ---------------- */

export async function serverAddReview(r: Omit<Review, 'id' | 'date'>): Promise<Review | null> {
  const res = await jsonFetch('/api/reviews', 'POST', r) as { ok?: boolean; review?: Review } | null
  return res?.ok && res.review ? res.review : null
}

export async function serverDeleteReview(id: string): Promise<boolean> {
  const res = await jsonFetch(`/api/reviews/${encodeURIComponent(id)}`, 'DELETE') as { ok?: boolean } | null
  return Boolean(res?.ok)
}

/* ---------------- admin authentication (server sessions) ---------------- */

export interface ServerUser {
  id: number
  name: string
  email: string
  role: 'customer' | 'admin'
  adminRole: string | null
  adminStatus: string | null
  mustSetPassword?: boolean
}

export interface ServerStaff {
  id: number
  name: string
  email: string
  adminRole: string | null
  adminStatus: string | null
  passwordSet: boolean
}

function errOf(res: unknown): string {
  const r = res as { error?: string; message?: string; errors?: Record<string, string[]> } | null
  if (r?.errors) {
    const first = Object.values(r.errors)[0]
    if (first && first[0]) return first[0]
  }
  return r?.error ?? r?.message ?? 'Request failed'
}

/** POST /api/auth/login — Laravel session sign-in. `null` = API unreachable. */
export async function serverLogin(email: string, password: string): Promise<
  { ok: true; mustSetPassword?: boolean; user: ServerUser } | { ok: false; error: string } | null
> {
  const res = await jsonFetch('/api/auth/login', 'POST', { email, password })
  if (res === null) return null
  const r = res as { ok?: boolean; mustSetPassword?: boolean; user?: ServerUser; error?: string; errors?: Record<string, string[]> }
  if (r.ok && r.user) return { ok: true, mustSetPassword: r.mustSetPassword, user: r.user }
  return { ok: false, error: errOf(res) }
}

/** POST /api/auth/logout — destroy the server session. `null` = unreachable. */
export async function serverLogout(): Promise<boolean | null> {
  const res = await jsonFetch('/api/auth/logout', 'POST', {})
  if (res === null) return null
  return Boolean((res as { ok?: boolean }).ok)
}

/** POST /api/auth/bootstrap — first-run Super Admin claim (ADMIN_SETUP_TOKEN). */
export async function serverBootstrap(email: string, token: string, password: string): Promise<
  { ok: true; user: ServerUser } | { ok: false; error: string } | null
> {
  const res = await jsonFetch('/api/auth/bootstrap', 'POST', { email, token, password })
  if (res === null) return null
  const r = res as { ok?: boolean; user?: ServerUser }
  if (r.ok && r.user) return { ok: true, user: r.user }
  return { ok: false, error: errOf(res) }
}

/** POST /api/auth/password — set own password (forced setup or account screen). */
export async function serverSetOwnPassword(
  password: string, currentPassword?: string,
): Promise<{ ok: boolean; error?: string } | null> {
  const res = await jsonFetch('/api/auth/password', 'POST', {
    password,
    ...(currentPassword ? { current_password: currentPassword } : {}),
  })
  if (res === null) return null
  const r = res as { ok?: boolean }
  return r.ok ? { ok: true } : { ok: false, error: errOf(res) }
}

/** GET /api/auth/staff — DB admin roster (Super Admin only). `null` = unreachable. */
export async function serverStaff(): Promise<ServerStaff[] | null> {
  const res = await jsonFetch('/api/auth/staff', 'GET') as { ok?: boolean; staff?: ServerStaff[] } | null
  return res?.ok && Array.isArray(res.staff) ? res.staff : null
}

/** POST /api/auth/staff/{id}/password — Super Admin issues a teammate password. */
export async function serverSetStaffPassword(
  id: number, password: string, mustChange: boolean,
): Promise<{ ok: true; staff: ServerStaff } | { ok: false; error: string } | null> {
  const res = await jsonFetch(`/api/auth/staff/${id}/password`, 'POST', {
    password,
    must_change: mustChange,
  })
  if (res === null) return null
  const r = res as { ok?: boolean; staff?: ServerStaff }
  if (r.ok && r.staff) return { ok: true, staff: r.staff }
  return { ok: false, error: errOf(res) }
}
