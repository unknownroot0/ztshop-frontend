import type { Product, Settings, Version, Size } from './types'

export function bdt(n: number): string {
  return '৳' + Math.round(n).toLocaleString('en-IN')
}

/** Unit price with size surcharge + version upcharge (jerseys only). */
export function unitPrice(p: Product, size: Size | undefined, version: Version, settings: Settings): number {
  let price = p.basePrice
  if (!p.isJersey) return price
  if (size === 'XXL') price += settings.surchargeXXL
  if (size === 'XXXL') price += settings.surchargeXXXL
  if (version === 'player') price += settings.playerUpcharge
  return price
}

/** Line total incl. customization fees. */
export function lineTotal(p: Product, size: Size | undefined, version: Version, qty: number, customName: string | undefined, customNumber: string | undefined, settings: Settings): number {
  let unit = unitPrice(p, size, version, settings)
  if (p.isJersey) {
    if (customName) unit += settings.customNameFee
    if (customNumber) unit += settings.customNumberFee
  }
  return unit * qty
}

export function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export function uid(prefix = ''): string {
  return prefix + Math.random().toString(36).slice(2, 8).toUpperCase()
}

export function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function nextOrderId(): string {
  return 'ZT-' + Math.floor(10400 + Math.random() * 900)
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export const SIZE_ORDER: Size[] = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL']
