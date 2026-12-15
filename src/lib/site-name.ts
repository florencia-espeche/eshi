import { prisma } from '@/lib/prisma'

/**
 * Single source of truth for the fallback site name.
 *
 * This is ONLY used when the DB is unreachable or SiteSettings.siteName is
 * empty. The real name always comes from Admin → Settings → "Nombre del Sitio".
 * Override the fallback with NEXT_PUBLIC_DEFAULT_SITE_NAME so no component
 * ever needs a hardcoded brand string.
 */
export const DEFAULT_SITE_NAME =
  process.env.NEXT_PUBLIC_DEFAULT_SITE_NAME?.trim() || 'Maison'

let _cache: string | null = null
let _time  = 0
const TTL  = 60_000

export async function getSiteName(): Promise<string> {
  if (_cache && Date.now() - _time < TTL) return _cache
  try {
    const s = await prisma.siteSettings.findUnique({
      where: { id: 'singleton' }, select: { siteName: true },
    })
    _cache = (s as any)?.siteName || DEFAULT_SITE_NAME
    _time  = Date.now()
  } catch { _cache = DEFAULT_SITE_NAME }
  return _cache!
}

/** Clears the cached site name — call after the admin updates settings. */
export function invalidateSiteNameCache() {
  _cache = null
  _time  = 0
}
