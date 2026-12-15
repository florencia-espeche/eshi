import Link from 'next/link'
import Image from 'next/image'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { formatPrice } from '@/lib/utils'

interface Props {
  productId:  string
  categoryId: string
}

export async function AdminRelatedProducts({ productId, categoryId }: Props) {
  const products = await safeQuery(() => prisma.product.findMany({
    where:   { categoryId, id: { not: productId } },
    orderBy: { createdAt: 'desc' },
    take:    8,
    include: {
      images:   { orderBy: { position: 'asc' }, take: 1 },
      variants: { select: { stock: true } },
    },
  }), [])

  if (products.length === 0) return (
    <div className="border border-dior-gray-200 bg-white p-6">
      <p className="font-body text-sm text-dior-gray-400">
        No hay otros productos en esta categoria.
      </p>
    </div>
  )

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {products.map(p => {
        const stock = p.variants.reduce((s, v) => s + v.stock, 0)
        const img   = p.images[0]?.url
        return (
          <div key={p.id} className="border border-dior-gray-200 bg-white p-3 flex flex-col gap-2">
            {/* Thumbnail */}
            <div className="relative overflow-hidden bg-dior-cream w-full" style={{ aspectRatio: '3/4' }}>
              {img
                ? <Image src={img} alt={p.name} fill className="object-cover" sizes="200px"/>
                : <div className="w-full h-full bg-dior-gray-100 flex items-center justify-center">
                    <span className="label-dior text-[8px] text-dior-gray-400">SIN IMG</span>
                  </div>
              }
              {/* Stock badge */}
              <span className={`absolute top-1.5 left-1.5 label-dior text-[8px] px-1.5 py-0.5 ${
                stock === 0 ? 'bg-red-500 text-white' : 'bg-white/90 text-dior-black'
              }`}>
                {stock === 0 ? 'SIN STOCK' : `${stock} uds`}
              </span>
            </div>

            {/* Name + price */}
            <p className="font-display text-[13px] font-light text-dior-black leading-tight line-clamp-2">
              {p.name}
            </p>
            <p className="font-body text-[12px] text-dior-gray-500">{formatPrice(p.price)}</p>

            {/* Actions */}
            <div className="flex gap-2 mt-auto">
              <Link href={`/admin/products/${p.id}`}
                className="flex-1 text-center label-dior text-[9px] border border-dior-gray-300 hover:border-dior-black px-2 py-1.5 transition-colors">
                Editar
              </Link>
              <Link href={`/en/product/${p.slug}`} target="_blank"
                className="label-dior text-[9px] border border-dior-gray-200 hover:border-dior-gray-400 px-2 py-1.5 transition-colors text-dior-gray-400 hover:text-dior-black">
                Ver
              </Link>
            </div>
          </div>
        )
      })}
    </div>
  )
}
