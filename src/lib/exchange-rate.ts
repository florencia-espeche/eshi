// Fetches live USD→ARS exchange rate from a public free API.
// Caches the result for 10 minutes to avoid hammering the API on every request.

let _cached: { rate: number; fetchedAt: number } | null = null
const CACHE_TTL = 10 * 60 * 1000 // 10 minutes

export async function getUsdToArs(): Promise<number> {
  const now = Date.now()
  if (_cached && now - _cached.fetchedAt < CACHE_TTL) {
    return _cached.rate
  }

  try {
    // Use the free exchangerate-api endpoint (no key needed for this one)
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      next: { revalidate: 600 }, // Next.js cache: revalidate every 10 min
    })
    if (!res.ok) throw new Error(`Exchange rate API error: ${res.status}`)
    const data = await res.json()
    const rate = data?.rates?.ARS
    if (!rate || typeof rate !== 'number') throw new Error('ARS rate not found in response')

    _cached = { rate, fetchedAt: now }
    console.log(`[FX] 1 USD = ${rate} ARS (fetched at ${new Date(now).toISOString()})`)
    return rate
  } catch (err) {
    console.error('[FX] Failed to fetch exchange rate:', err)
    // Fallback to a safe hardcoded rate if the API is down
    const fallback = _cached?.rate ?? 1300
    console.warn(`[FX] Using fallback rate: ${fallback} ARS/USD`)
    return fallback
  }
}

// Convert a USD amount to ARS, rounded to the nearest peso
export async function usdToArs(usd: number): Promise<number> {
  const rate = await getUsdToArs()
  return Math.round(usd * rate)
}

// Format ARS price for display
export function formatArs(ars: number): string {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(ars)
}

// Format USD price for display
export function formatUsd(usd: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(usd)
}
