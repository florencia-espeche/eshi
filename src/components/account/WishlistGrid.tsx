'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useFormatPrice } from '@/hooks/useFormatPrice'

interface WishlistProduct {
  id: string; name: string; slug: string; price: number
  images: { url: string }[]
}

export function WishlistGrid({
  initialItems, lang,
}: {
  initialItems: { product: WishlistProduct }[]
  lang: string
}) {
  const formatPrice = useFormatPrice()
  const [items, setItems] = useState(initialItems)
  const [removing, setRemoving] = useState<string | null>(null)
  const es = lang === 'es'
  const l  = (p: string) => `/${lang}${p}`

  const handleRemove = async (productId: string) => {
    setRemoving(productId)
    try {
      const res = await fetch('/api/wishlist', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      })
      if (res.ok) setItems(prev => prev.filter(i => i.product.id !== productId))
    } finally {
      setRemoving(null)
    }
  }

  if (items.length === 0) return (
    <div className="text-center py-24 bg-white border border-dior-gray-200">
      <p className="font-display text-2xl font-light text-dior-gray-400 mb-4">
        {es ? 'Tu lista esta vacia' : 'Your wishlist is empty'}
      </p>
      <Link href={l('/collections/women')} className="btn-dior px-10 py-3 text-[11px] mt-6 inline-block">
        {es ? 'Explorar Colecciones' : 'Explore Collections'}
      </Link>
    </div>
  )

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10">
      {items.map(({ product }) => (
        <div key={product.id} className="group relative">
          {/* Remove button */}
          <button
            onClick={() => handleRemove(product.id)}
            disabled={removing === product.id}
            title={es ? 'Quitar de la lista' : 'Remove from wishlist'}
            className={`absolute top-2 right-2 z-10 w-8 h-8 flex items-center justify-center
              bg-white/90 backdrop-blur-sm border border-dior-gray-200 hover:border-red-400
              hover:text-red-500 text-dior-gray-500 transition-all
              ${removing === product.id ? 'opacity-40' : ''}`}>
            {removing === product.id ? (
              <svg className="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12"/>
              </svg>
            )}
          </button>

          {/* Product card */}
          <Link href={l(`/product/${product.slug}`)} className="block">
            <div className="relative overflow-hidden bg-dior-cream mb-4 product-image-swap" style={{ aspectRatio: '3/4' }}>
              {product.images[0] && (
                <Image src={product.images[0].url} alt={product.name} fill
                  className="object-cover img-main transition-transform duration-700 group-hover:scale-[1.03]"
                  sizes="(max-width: 640px) 50vw, 25vw"/>
              )}
              {product.images[1] && (
                <Image src={product.images[1].url} alt={product.name} fill
                  className="object-cover img-alt" sizes="(max-width: 640px) 50vw, 25vw"/>
              )}
            </div>
            <p className="font-display text-base font-light mb-1 group-hover:opacity-60 transition-opacity">
              {product.name}
            </p>
            <p className="font-body text-sm text-dior-gray-500">
                {formatPrice(product.price)}
              </p>
          </Link>
        </div>
      ))}
    </div>
  )
}
