'use client'

import { useState } from 'react'
import { useCartStore } from '@/store/cart'

interface Product {
  id: string
  name: string
  price: number
  slug: string
  images: { url: string }[]
  variants: { id: string; size: string | null; color: string | null; stock: number }[]
}

export function AddToCartButton({ product }: { product: Product }) {
  const [selectedVariant, setSelectedVariant] = useState<string | null>(
    product.variants[0]?.id ?? null
  )
  const [added, setAdded] = useState(false)
  const addItem = useCartStore((s) => s.addItem)

  const variant = product.variants.find((v) => v.id === selectedVariant)

  const handleAdd = () => {
    addItem({
      productId: product.id,
      variantId: selectedVariant ?? undefined,
      name: product.name,
      price: product.price,
      image: product.images[0]?.url ?? '',
      size: variant?.size ?? undefined,
      color: variant?.color ?? undefined,
      slug: product.slug,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <button
      onClick={handleAdd}
      className={`btn-dior w-full py-4 text-[11px] transition-all duration-300 ${
        added ? 'bg-dior-gray-700' : ''
      }`}
    >
      {added ? 'Added to Bag ✓' : 'Add to Shopping Bag'}
    </button>
  )
}
