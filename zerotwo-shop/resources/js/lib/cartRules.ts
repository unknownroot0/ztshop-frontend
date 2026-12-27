/* Cart validation engine — plan §25.4 (enforced in Phase 3).
 *
 * Resolution order per plan §25.6 business rules:
 *   1. Global limits (§25.1) are the default configuration.
 *   2. Product-specific limits (§25.2) override the global quantity settings.
 *   3. Customer-specific overrides (§25.3) beat group and global caps.
 *   4. Cart limits are enforced before checkout.
 *   5. Changing limits never deletes cart items — validateCart() reports the
 *      violations so the storefront can show warnings instead.
 */
import type {
  CartItem, Product, Settings, PurchaseLimitsConfig, ProductLimit,
  CustomerLimitOverride, User, CustomerGroup, Order,
} from './types'
import { lineTotal } from './utils'

export interface CartContext {
  limits: PurchaseLimitsConfig
  productLimits: Record<string, ProductLimit>
  customerLimits: Record<string, CustomerLimitOverride>
  products: Product[]
  settings: Settings
  session: User | null
  orders: Order[]
  cart: CartItem[]
}

export interface CartStats {
  units: number
  distinct: number
  value: number
  perProduct: Record<string, number>
}

export type ViolationCode =
  | 'guest_blocked' | 'guest_value'
  | 'max_distinct' | 'max_units' | 'max_value' | 'min_qty'
  | 'product_min' | 'product_max' | 'product_customer_cap' | 'product_once'

export interface CartViolation {
  code: ViolationCode
  /** true = blocks checkout (§25.4); cart page shows it as a warning banner. */
  blocking: boolean
  message: string
  productId?: string
  maxAllowed?: number | null
}

/** Total units of each product across the whole cart (all size/version lines). */
export function cartStats(cart: CartItem[], products: Product[], settings: Settings): CartStats {
  const perProduct: Record<string, number> = {}
  let units = 0
  let value = 0
  const ids = new Set<string>()
  for (const c of cart) {
    const p = products.find((x) => x.id === c.productId)
    if (!p) continue
    units += c.qty
    ids.add(c.productId)
    perProduct[c.productId] = (perProduct[c.productId] ?? 0) + c.qty
    value += lineTotal(p, c.size, c.version, c.qty, c.customName, c.customNumber, settings)
  }
  return { units, distinct: ids.size, value, perProduct }
}

/** Units of a product this customer already ordered (non-cancelled), for §25.2 maxPerCustomer / allowMultiple. */
export function purchasedUnitsFor(productId: string, session: User | null, orders: Order[]): number {
  if (!session) return 0
  return orders
    .filter((o) => o.userId === session.id && o.status !== 'Cancelled')
    .flatMap((o) => o.items)
    .filter((i) => i.productId === productId)
    .reduce((s, i) => s + i.qty, 0)
}

/** Whether the global limits apply to the current shopper (§25.1 appliesTo). */
export function globalLimitsApply(session: User | null, limits: PurchaseLimitsConfig): boolean {
  if (!limits.enabled) return false
  if (limits.appliesTo === 'both') return true
  if (limits.appliesTo === 'guests') return !session
  return !!session
}

/**
 * Cart-wide caps after the full override chain:
 * global → group caps (§25.3) → customer overrides (§25.3).
 * A null cap inherits the previous level; a set cap replaces it.
 */
export function effectiveCartCaps(ctx: CartContext): {
  maxDistinctProducts: number | null
  maxTotalUnits: number | null
  maxCartValue: number | null
  minCartQty: number | null
} {
  const { limits, session, customerLimits } = ctx
  const apply = globalLimitsApply(session, limits)
  const base = {
    maxDistinctProducts: apply ? limits.maxDistinctProducts : null,
    maxTotalUnits: apply ? limits.maxTotalUnits : null,
    maxCartValue: apply ? limits.maxCartValue : null,
    minCartQty: apply ? limits.minCartQty : null,
  }
  if (session) {
    const gl = limits.groupLimits[(session.group ?? 'retail') as CustomerGroup]
    if (gl) {
      if (gl.maxTotalUnits !== null) base.maxTotalUnits = gl.maxTotalUnits
      if (gl.maxCartValue !== null) base.maxCartValue = gl.maxCartValue
    }
    const o = customerLimits[session.id]
    if (o && o.enabled) {
      if (o.maxTotalUnits !== null) base.maxTotalUnits = o.maxTotalUnits
      if (o.maxCartValue !== null) base.maxCartValue = o.maxCartValue
    }
  }
  return base
}

/** Enabled product-specific rule for a product, or null when global defaults apply. */
export function productRuleFor(productId: string, ctx: CartContext): ProductLimit | null {
  const pl = ctx.productLimits[productId]
  return pl && pl.enabled ? pl : null
}

/**
 * How many more units of `p` may be added to the cart right now.
 * null = unlimited. Considers product rules (§25.2), customer caps (§25.3),
 * cart-wide caps (§25.1) and stock.
 */
export function maxAddableForProduct(p: Product, ctx: CartContext): number | null {
  const { cart, session, orders } = ctx
  const stats = cartStats(cart, ctx.products, ctx.settings)
  const caps = effectiveCartCaps(ctx)
  const pl = productRuleFor(p.id, ctx)
  const inCart = stats.perProduct[p.id] ?? 0
  const candidates: number[] = []

  /* Phase 5: an out-of-stock product can never be added — 0, not unlimited. */
  if (p.stock <= 0) return 0
  candidates.push(p.stock - inCart)
  if (caps.maxTotalUnits !== null) candidates.push(caps.maxTotalUnits - stats.units)
  if (pl) {
    if (pl.maxPerOrder !== null) candidates.push(pl.maxPerOrder - inCart)
    if (pl.maxPerCustomer !== null) {
      const purchased = purchasedUnitsFor(p.id, session, orders)
      candidates.push(pl.maxPerCustomer - purchased - inCart)
    }
    if (!pl.allowMultiple && purchasedUnitsFor(p.id, session, orders) > 0) return 0
  }
  if (!candidates.length) return null
  return Math.max(0, Math.min(...candidates.filter((n) => Number.isFinite(n))))
}

/** Validate the whole cart. All violations block checkout (§25.4). */
export function validateCart(ctx: CartContext): { ok: boolean; violations: CartViolation[] } {
  const { cart, products, settings, session, limits } = ctx
  const violations: CartViolation[] = []
  if (cart.length === 0) return { ok: true, violations }

  const stats = cartStats(cart, products, settings)
  const caps = effectiveCartCaps(ctx)

  /* guest restrictions (§25.3 / §25.1) */
  if (!session) {
    if (!limits.guestCheckoutEnabled) {
      violations.push({
        code: 'guest_blocked', blocking: true,
        message: 'Guest checkout is currently disabled by the store. Please sign in or create an account to place your order.',
      })
    } else if (limits.guestMaxCartValue !== null && stats.value > limits.guestMaxCartValue) {
      violations.push({
        code: 'guest_value', blocking: true, maxAllowed: limits.guestMaxCartValue,
        message: `Guest orders are limited to ৳${limits.guestMaxCartValue.toLocaleString('en-IN')}. Your cart totals ৳${Math.round(stats.value).toLocaleString('en-IN')} — sign in or remove some items.`,
      })
    }
  }

  /* global cart limits (§25.1) */
  if (caps.maxDistinctProducts !== null && stats.distinct > caps.maxDistinctProducts) {
    violations.push({
      code: 'max_distinct', blocking: true, maxAllowed: caps.maxDistinctProducts,
      message: `Cart limit: maximum ${caps.maxDistinctProducts} different products allowed — your cart has ${stats.distinct}. Remove some items to continue.`,
    })
  }
  if (caps.maxTotalUnits !== null && stats.units > caps.maxTotalUnits) {
    violations.push({
      code: 'max_units', blocking: true, maxAllowed: caps.maxTotalUnits,
      message: `Cart limit: maximum ${caps.maxTotalUnits} total units allowed — your cart has ${stats.units}.`,
    })
  }
  if (caps.maxCartValue !== null && stats.value > caps.maxCartValue) {
    violations.push({
      code: 'max_value', blocking: true, maxAllowed: caps.maxCartValue,
      message: `Cart limit: maximum cart value ৳${caps.maxCartValue.toLocaleString('en-IN')} — your cart totals ৳${Math.round(stats.value).toLocaleString('en-IN')}.`,
    })
  }
  if (caps.minCartQty !== null && stats.units < caps.minCartQty) {
    violations.push({
      code: 'min_qty', blocking: true, maxAllowed: caps.minCartQty,
      message: `Minimum ${caps.minCartQty} total units required before checkout — add ${caps.minCartQty - stats.units} more.`,
    })
  }

  /* product-specific rules (§25.2) — plan-format messages */
  for (const c of cart) {
    const p = products.find((x) => x.id === c.productId)
    if (!p) continue
    const pl = productRuleFor(p.id, ctx)
    if (!pl) continue
    const qty = stats.perProduct[p.id] ?? 0
    if (pl.min > qty) {
      violations.push({
        code: 'product_min', blocking: true, productId: p.id, maxAllowed: pl.min,
        message: `Minimum ${pl.min} units required for ${p.name}. You have ${qty} in the cart.`,
      })
    }
    if (pl.maxPerOrder !== null && qty > pl.maxPerOrder) {
      violations.push({
        code: 'product_max', blocking: true, productId: p.id, maxAllowed: pl.maxPerOrder,
        message: `Maximum ${pl.maxPerOrder} units allowed for ${p.name}. You have already added ${qty}.`,
      })
    }
    if (pl.maxPerCustomer !== null) {
      const purchased = purchasedUnitsFor(p.id, session, ctx.orders)
      if (purchased + qty > pl.maxPerCustomer) {
        violations.push({
          code: 'product_customer_cap', blocking: true, productId: p.id, maxAllowed: pl.maxPerCustomer,
          message: `You can purchase at most ${pl.maxPerCustomer} units of ${p.name} in total — you already ordered ${purchased} and have ${qty} in the cart.`,
        })
      }
    }
    if (!pl.allowMultiple && purchasedUnitsFor(p.id, session, ctx.orders) > 0) {
      violations.push({
        code: 'product_once', blocking: true, productId: p.id, maxAllowed: 1,
        message: `${p.name} is limited to one purchase per customer — you already ordered it. Remove it from the cart to continue.`,
      })
    }
  }

  return { ok: violations.length === 0, violations }
}

/** The largest qty a stepper may offer for one cart line (1 … max). */
export function maxQtyForLine(item: CartItem, ctx: CartContext): number | null {
  const p = ctx.products.find((x) => x.id === item.productId)
  if (!p) return null
  return maxAddableForProduct(p, ctx)
}

/** Result of an enforced add-to-cart. */
export interface AddResult {
  added: number
  maxAddable: number | null
  message?: string
  ok: boolean
}
