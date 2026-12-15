'use client'

import { useState, useEffect } from 'react'
import { formatPrice, formatPriceARS } from '@/lib/utils'

interface ExchangeState {
  rate: number | null
  loading: boolean
}

// Singleton cache so multiple components share one fetch per page load
let _cache: { rate: number; ts: number } | null = null
const CACHE_TTL = 10 * 60 * 1000 // 10 min

export function useExchangeRate(lang: string) {
  const [state, setState] = useState<ExchangeState>({
    rate: _cache?.rate ?? null,
    loading: lang === 'es' && !_cache,
  })

  useEffect(() => {
    if (lang !== 'es') return

    const now = Date.now()
    if (_cache && now - _cache.ts < CACHE_TTL) {
      setState({ rate: _cache.rate, loading: false })
      return
    }

    let cancelled = false
    fetch('/api/exchange-rate')
      .then(r => r.json())
      .then(data => {
        if (cancelled) return
        _cache = { rate: data.rate, ts: Date.now() }
        setState({ rate: data.rate, loading: false })
      })
      .catch(() => {
        if (!cancelled) setState(prev => ({ ...prev, loading: false }))
      })

    return () => { cancelled = true }
  }, [lang])

  // Returns the price formatted for the current locale
  const formatLocalized = (usd: number): string => {
    if (lang === 'es') {
      if (state.rate) return formatPriceARS(Math.round(usd * state.rate))
      return '...' // loading
    }
    return formatPrice(usd)
  }

  return { rate: state.rate, loading: state.loading, formatLocalized }
}
