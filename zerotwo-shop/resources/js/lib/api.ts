/* Phase 4 — storefront API client for the real data layer.
 *
 * The §25.4 rules engine runs server-side now (app/Services/CartRules.php);
 * client-side checks remain the instant-feedback layer. Every helper returns
 * `null` on network failure so screens can fall back to the pure-demo flow
 * (e.g. static previews) without breaking.
 */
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
