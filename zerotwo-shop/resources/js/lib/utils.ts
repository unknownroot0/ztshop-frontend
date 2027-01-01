import type { Product, Settings, Version, Size } from './types'

export function bdt(n: number): string {
  return '৳' + Math.round(n).toLocaleString('en-IN')
}

/** Unit price before any product-level sale discount. */
export function preDiscountUnitPrice(p: Product, size: Size | undefined, version: Version, settings: Settings): number {
  let price = p.basePrice
  if (!p.isJersey) return price
  if (size === 'XXL') price += settings.surchargeXXL
  if (size === 'XXXL') price += settings.surchargeXXXL
  if (version === 'player') price += settings.playerUpcharge
  return price
}

/** Apply the product-level sale discount (Discount management). */
export function applyDiscount(p: Product, price: number): number {
  return p.discountPct && p.discountPct > 0 ? Math.round(price * (1 - p.discountPct / 100)) : price
}

/** Unit price with size surcharge + version upcharge − product sale discount. */
export function unitPrice(p: Product, size: Size | undefined, version: Version, settings: Settings): number {
  return applyDiscount(p, preDiscountUnitPrice(p, size, version, settings))
}

/** Discounted base price for card/listing displays. */
export function discountedBase(p: Product): number {
  return applyDiscount(p, p.basePrice)
}

/** Units left for a size when per-size stock tracking is on (null = not tracked). */
export function sizeStockLeft(p: Product, size: Size | undefined): number | null {
  if (!p.sizeStock || size === undefined) return null
  return p.sizeStock[size] ?? 0
}

/** Read an image file and downscale it into a browser-local data URL (demo gallery). */
export function fileToDataUrl(file: File, maxSide = 900, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the image file.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Could not decode the image.'))
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) { resolve(String(reader.result)); return }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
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

/** Phase 3 — compact relative timestamp ("5m ago") shown next to the absolute time in logs. */
export function relTime(iso: string): string {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 45) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)}m ago`
  if (s < 86400) return `${Math.round(s / 3600)}h ago`
  if (s < 604800) return `${Math.round(s / 86400)}d ago`
  return formatDateTime(iso)
}

export function nextOrderId(): string {
  return 'ZT-' + Math.floor(10400 + Math.random() * 900)
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export const SIZE_ORDER: Size[] = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL']
