import { headers } from 'next/headers'

/**
 * Returns the current app URL dynamically from the request headers.
 * Works with Cloudflare Tunnel, ngrok, localhost, or any public URL.
 * Falls back to NEXT_PUBLIC_APP_URL or APP_URL env vars if no headers available.
 */
export async function getAppUrl(): Promise<string> {
  try {
    const hdrs = await headers()
    const host  = hdrs.get('x-forwarded-host') ?? hdrs.get('host') ?? ''
    const proto = hdrs.get('x-forwarded-proto') ?? 'https'
    if (host) return `${proto}://${host}`.replace(/\/$/, '')
  } catch {}
  // Fallback to env vars
  return (
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_URL ??
    'http://localhost:3000'
  ).replace(/\/$/, '')
}

/**
 * Sync version using env vars only (for module-level constants).
 * Use getAppUrl() in async functions instead.
 */
export function getAppUrlSync(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_URL ??
    'http://localhost:3000'
  ).replace(/\/$/, '')
}
