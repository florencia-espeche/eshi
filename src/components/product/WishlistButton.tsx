'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export function WishlistButton({
  productId, initialInWishlist = false, lang = 'en',
}: {
  productId: string
  initialInWishlist?: boolean
  lang?: string
}) {
  const [inWishlist, setInWishlist] = useState(initialInWishlist)
  const [loading,    setLoading]    = useState(false)
  const { data: session }           = useSession()
  const router                      = useRouter()

  const handleToggle = async () => {
    if (!session?.user) {
      router.push(`/${lang}/auth/login`)
      return
    }
    const prev = inWishlist
    setInWishlist(!prev) // optimistic
    setLoading(true)
    try {
      const res = await fetch('/api/wishlist', {
        method: prev ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      })
      if (!res.ok) setInWishlist(prev) // revert
    } catch {
      setInWishlist(prev)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button onClick={handleToggle} disabled={loading}
      title={inWishlist ? 'Quitar de lista de deseos' : 'Agregar a lista de deseos'}
      className={`w-11 h-11 flex items-center justify-center border transition-all duration-200 ${
        inWishlist
          ? 'border-dior-black bg-dior-black text-white'
          : 'border-dior-gray-300 hover:border-dior-black text-dior-gray-500 hover:text-dior-black'
      } disabled:opacity-50`}>
      <svg width="18" height="18" viewBox="0 0 24 24"
        fill={inWishlist ? 'currentColor' : 'none'}
        stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
        className="transition-transform duration-200 hover:scale-110">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
      </svg>
    </button>
  )
}
