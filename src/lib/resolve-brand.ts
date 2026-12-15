import { getSiteName } from '@/lib/site-name'

/**
 * Resolves the store's brand name inside content that comes from the database
 * (static pages, footer links, menu labels, home sections).
 *
 * Handles two conventions:
 *  - `{{SITENAME}}` — the explicit placeholder used in dictionaries and seeds.
 *  - A bare legacy brand word left over in older seed data.
 *
 * The legacy word is configurable via LEGACY_BRAND_NAME so it can be switched
 * off (set it empty) once the seeded content no longer contains it.
 */
const LEGACY_BRAND = (process.env.LEGACY_BRAND_NAME ?? 'Dior').trim()

/** Replaces brand placeholders in a single string. */
export function resolveBrand(text: string, siteName: string): string {
  let out = text.replace(/\{\{SITENAME\}\}/g, siteName)
  if (LEGACY_BRAND) {
    // Word-boundary match (any capitalization: "Dior", "DIOR") so product lines like "Dioriviera" stay untouched
    out = out.replace(new RegExp(`\\b${LEGACY_BRAND}\\b`, 'gi'), siteName)
  }
  return out
}

/** Same as resolveBrand but tolerates null/undefined. */
export function resolveBrandOpt<T extends string | null | undefined>(
  text: T,
  siteName: string,
): T {
  return (text ? resolveBrand(text, siteName) : text) as T
}

/** Convenience wrapper that fetches the site name itself. */
export async function withBrand(text: string): Promise<string> {
  return resolveBrand(text, await getSiteName())
}
