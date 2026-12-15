'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

// Checks localStorage for a pending MP order on every page load.
// If found and less than 30 minutes old, redirects to success page
// so the server can verify payment with the MP API.
export function MPReturnChecker() {
  const router = useRouter()

  useEffect(() => {
    try {
      const raw = localStorage.getItem('mp_pending_order')
      if (!raw) return
      const { orderId, lang, ts } = JSON.parse(raw)
      if (!orderId) return

      // Only check if less than 30 minutes old
      const ageMs = Date.now() - ts
      if (ageMs > 30 * 60 * 1000) {
        localStorage.removeItem('mp_pending_order')
        return
      }

      // Remove immediately to avoid redirect loop
      localStorage.removeItem('mp_pending_order')

      // Redirect to success page — server will verify payment with MP API
      router.push(`/${lang}/checkout/success?order=${orderId}`)
    } catch {}
  }, [router])

  return null
}
