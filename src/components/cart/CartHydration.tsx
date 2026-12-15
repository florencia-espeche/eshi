'use client'

import { useEffect } from 'react'
import { useCartStore } from '@/store/cart'

/**
 * Triggers Zustand persist rehydration after client mount.
 * Required because skipHydration: true prevents SSR mismatches
 * but means we must manually rehydrate on the client.
 */
export function CartHydration() {
  useEffect(() => {
    useCartStore.persist.rehydrate()
  }, [])
  return null
}
