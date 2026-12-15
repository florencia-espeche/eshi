'use client'

import Link from 'next/link'
import Image from 'next/image'
import { formatPrice } from '@/lib/utils'

export interface ProductListItem {
  id: string
  name: string
  slug: string
  price: number
  isNew: boolean
  featured: boolean
  category: { id: string; name: string } | null
  images: { url: string }[]
  variants: { stock: number }[]
}

export function ProductRow({
  product, onDelete, deleting,
}: {
  product: ProductListItem
  onDelete: (id: string, name: string) => void
  deleting: boolean
}) {
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0)
  const img = product.images[0]?.url
  const stockColor = totalStock === 0 ? 'text-red-500' : totalStock < 5 ? 'text-amber-600' : 'text-dior-gray-600'

  return (
    <tr className="border-b border-dior-gray-100 hover:bg-dior-gray-50 group">
      <td className="py-3 px-4">
        <div className="flex items-center gap-3">
          <div className="relative w-12 h-14 bg-dior-cream shrink-0 overflow-hidden">
            {img
              ? <Image src={img} alt={product.name} fill className="object-cover" sizes="48px"/>
              : <div className="w-full h-full bg-dior-gray-100 flex items-center justify-center">
                  <span className="label-dior text-[8px] text-dior-gray-400">SIN IMG</span>
                </div>
            }
          </div>
          <div className="min-w-0">
            <p className="font-body text-sm text-dior-black truncate max-w-[200px]">{product.name}</p>
            <p className="label-dior text-[9px] text-dior-gray-400 truncate max-w-[200px]">{product.slug}</p>
          </div>
        </div>
      </td>
      <td className="py-3 px-4 font-body text-[13px] text-dior-gray-600">{product.category?.name ?? '-'}</td>
      <td className="py-3 px-4 font-body text-[13px] text-dior-black">{formatPrice(product.price)}</td>
      <td className="py-3 px-4">
        <span className={`font-body text-[13px] ${stockColor}`}>{totalStock}</span>
        {totalStock === 0 && <span className="label-dior text-[8px] text-red-400 ml-1">SIN STOCK</span>}
      </td>
      <td className="py-3 px-4">
        <div className="flex gap-1.5 flex-wrap">
          {product.isNew     && <span className="label-dior text-[8px] bg-dior-black text-white px-2 py-0.5">New</span>}
          {product.featured  && <span className="label-dior text-[8px] bg-dior-gray-200 text-dior-black px-2 py-0.5">Featured</span>}
        </div>
      </td>
      <td className="py-3 px-4 text-right">
        <div className="flex items-center gap-3 justify-end">
          <Link href={`/admin/products/${product.id}`}
            className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black text-dior-gray-600 hover:text-dior-black px-3 py-1.5 transition-colors">
            Editar
          </Link>
          <button
            onClick={() => onDelete(product.id, product.name)}
            disabled={deleting}
            className="label-dior text-[10px] border border-red-200 hover:border-red-500 text-red-400 hover:text-red-600 px-3 py-1.5 transition-colors disabled:opacity-40">
            {deleting ? '...' : 'Eliminar'}
          </button>
        </div>
      </td>
    </tr>
  )
}
