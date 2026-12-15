import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// USD - default for English site (prices stored in DB as USD)
export function formatPrice(price: number, lang?: string, arsRate?: number): string {
  if (lang === 'es') {
    const ars = arsRate ? Math.round(price * arsRate) : Math.round(price)
    return 'ARS ' + new Intl.NumberFormat('es-AR', {
      minimumFractionDigits: 0, maximumFractionDigits: 0,
    }).format(ars)
  }
  return 'USD ' + new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(price)
}

// ARS - used on the Spanish site after converting from USD
export function formatPriceARS(price: number) {
  return 'ARS ' + new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(price)
}

// Convert USD to ARS and format - rate comes from the exchange-rate API
export function formatPriceLocalized(usd: number, lang: string, arsRate?: number): string {
  if (lang === 'es' && arsRate) return formatPriceARS(Math.round(usd * arsRate))
  return formatPrice(usd)
}

export function slugify(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export function truncate(str: string, length: number) {
  return str.length > length ? str.slice(0, length) + '...' : str
}


// Format a stored order price using its original purchase currency
export function formatOrderPrice(total: number, currency: string, displayTotal?: number | null): string {
  if (currency === "ARS") {
    const amount = displayTotal ?? total
    return "ARS " + Math.round(amount).toLocaleString("es-AR")
  }
  return "USD " + total.toFixed(2)
}
