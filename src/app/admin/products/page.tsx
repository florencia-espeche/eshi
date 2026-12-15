import { buildCategoryOptions } from '@/lib/category-options'
import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import Image from 'next/image'
import { formatPrice } from '@/lib/utils'
import { DeleteProductButton } from '@/components/admin/DeleteProductButton'

export const dynamic = 'force-dynamic'

export default async function AdminProductsPage({
searchParams,
}: {
  searchParams: Promise<{ q?: string; categoryId?: string; page?: string }>
}) {
  const _sp = await searchParams
  await requireAdmin()

  const q          = _sp.q ?? ''
  const categoryId = _sp.categoryId ?? ''
  const page       = Math.max(1, Number(_sp.page ?? 1))
  const perPage    = 30

  const where: any = {}
  if (q)          where.OR = [
    { name: { contains: q, mode: 'insensitive' } },
    { slug: { contains: q, mode: 'insensitive' } },
  ]
  if (categoryId) where.categoryId = categoryId

  const [products, total, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * perPage,
      take: perPage,
      include: {
        category: { select: { id: true, name: true } },
        images:   { orderBy: { position: 'asc' }, take: 1 },
        variants: { select: { stock: true } },
      },
    }),
    prisma.product.count({ where }),
    prisma.category.findMany({ select: { id: true, name: true, slug: true, parentId: true }, orderBy: { name: 'asc' } }),
  ])

  const totalPages = Math.ceil(total / perPage)

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Productos</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          {total} productos en total
        </p>
      </div>

      {/* Filters */}
      <form method="GET" className="flex flex-wrap gap-3 mb-6">
        <input name="q" defaultValue={q}
          placeholder="Buscar nombre o slug..."
          className="flex-1 max-w-xs border border-dior-gray-300 px-4 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white"/>
        <select name="categoryId" defaultValue={categoryId}
          className="border border-dior-gray-300 px-3 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white">
          <option value="">Todas las categorias</option>
          {buildCategoryOptions(categories).map(c => (
            <option key={c.id} value={c.id}>
              {c.depth === 0 ? `▸ ${c.name}` : c.depth === 1 ? `\u00A0\u00A0\u00A0\u00A0└ ${c.name}` : `\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0└ ${c.name}`}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-dior px-6 py-2.5 text-[11px]">Buscar</button>
        {(q || categoryId) && (
          <Link href="/admin/products" className="label-dior text-[10px] text-dior-gray-500 hover:text-dior-black self-center">
            Limpiar
          </Link>
        )}
        <Link href="/admin/products/new" className="btn-dior px-6 py-2.5 text-[11px] ml-auto">
          + Nuevo Producto
        </Link>
      </form>

      {/* Table */}
      <div className="bg-white border border-dior-gray-200">
        {products.length === 0 ? (
          <div className="text-center py-20">
            <p className="font-body text-sm text-dior-gray-400">No se encontraron productos.</p>
            <Link href="/admin/products/new" className="btn-dior px-8 py-3 text-[11px] mt-6 inline-block">
              + Crear primer producto
            </Link>
          </div>
        ) : (
          <>
            {/* Mobile: cards */}
            <div className="sm:hidden divide-y divide-dior-gray-100">
              {products.map(product => {
                const totalStock = product.variants.reduce((s, v) => s + v.stock, 0)
                const img        = product.images[0]?.url
                const stockColor = totalStock === 0 ? 'text-red-500' : totalStock < 5 ? 'text-amber-600' : 'text-dior-gray-600'
                return (
                  <div key={product.id} className="flex items-center gap-3 px-4 py-3 bg-white">
                    <div className="relative w-12 h-14 bg-dior-cream shrink-0 overflow-hidden">
                      {img
                        ? <Image src={img} alt={product.name} fill className="object-cover" sizes="48px"/>
                        : <div className="w-full h-full bg-dior-gray-100"/>
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-body text-sm text-dior-black truncate">{product.name}</p>
                      <p className="font-body text-[12px] text-dior-gray-500">{product.category?.name ?? '-'} · {formatPrice(product.price)}</p>
                      <p className={`font-body text-[11px] ${stockColor}`}>Stock: {totalStock}</p>
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <Link href={`/admin/products/${product.id}`}
                        className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-3 py-1.5 text-center transition-colors">
                        Editar
                      </Link>
                      <DeleteProductButton id={product.id} name={product.name}/>
                    </div>
                  </div>
                )
              })}
            </div>
            {/* Desktop: table */}
            <div className="hidden sm:block overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="border-b border-dior-gray-200 bg-dior-gray-50">
                <th className="text-left py-3 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">Producto</th>
                <th className="text-left py-3 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">Categoria</th>
                <th className="text-left py-3 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">Precio USD</th>
                <th className="text-left py-3 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">Stock</th>
                <th className="text-left py-3 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">Flags</th>
                <th className="text-right py-3 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {products.map(product => {
                const totalStock = product.variants.reduce((s, v) => s + v.stock, 0)
                const img        = product.images[0]?.url
                const stockColor = totalStock === 0 ? 'text-red-500' : totalStock < 5 ? 'text-amber-600' : 'text-dior-gray-600'
                return (
                  <tr key={product.id} className="border-b border-dior-gray-100 hover:bg-dior-gray-50">
                    {/* Product */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="relative w-12 h-14 bg-dior-cream shrink-0 overflow-hidden">
                          {img
                            ? <Image src={img} alt={product.name} fill className="object-cover" sizes="48px"/>
                            : <div className="w-full h-full bg-dior-gray-100 flex items-center justify-center">
                                <span className="label-dior text-[8px] text-dior-gray-400">IMG</span>
                              </div>
                          }
                        </div>
                        <div className="min-w-0">
                          <p className="font-body text-sm text-dior-black truncate max-w-[180px]">{product.name}</p>
                          <p className="label-dior text-[9px] text-dior-gray-400 truncate max-w-[180px]">{product.slug}</p>
                        </div>
                      </div>
                    </td>
                    {/* Category */}
                    <td className="py-3 px-4 font-body text-[13px] text-dior-gray-600">
                      {product.category?.name ?? '-'}
                    </td>
                    {/* Price */}
                    <td className="py-3 px-4 font-body text-[13px] text-dior-black">
                      {formatPrice(product.price)}
                    </td>
                    {/* Stock */}
                    <td className="py-3 px-4">
                      <span className={`font-body text-[13px] ${stockColor}`}>{totalStock}</span>
                      {totalStock === 0 && (
                        <span className="label-dior text-[8px] text-red-400 ml-1 block">SIN STOCK</span>
                      )}
                    </td>
                    {/* Flags */}
                    <td className="py-3 px-4">
                      <div className="flex gap-1 flex-wrap">
                        {product.isNew    && <span className="label-dior text-[8px] bg-dior-black text-white px-2 py-0.5">New</span>}
                        {product.featured && <span className="label-dior text-[8px] bg-dior-gray-200 text-dior-black px-2 py-0.5">★</span>}
                      </div>
                    </td>
                    {/* Actions */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 justify-end">
                        <Link
                          href={`/admin/products/${product.id}`}
                          className="inline-flex items-center px-3 py-1.5 border border-dior-gray-300 hover:border-dior-black label-dior text-[10px] text-dior-gray-600 hover:text-dior-black transition-colors">
                          Editar
                        </Link>
                        <DeleteProductButton id={product.id} name={product.name}/>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
            </div>
          </>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          {page > 1 && (
            <Link href={`/admin/products?${new URLSearchParams({ q, categoryId, page: String(page - 1) })}`}
              className="px-3 py-1.5 border border-dior-gray-200 label-dior text-[10px] hover:border-dior-black">
              &larr;
            </Link>
          )}
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <Link key={p} href={`/admin/products?${new URLSearchParams({ q, categoryId, page: String(p) })}`}
              className={`px-3 py-1.5 label-dior text-[10px] border transition-colors ${
                p === page ? 'bg-dior-black text-white border-dior-black' : 'border-dior-gray-200 hover:border-dior-black'
              }`}>
              {p}
            </Link>
          ))}
          {page < totalPages && (
            <Link href={`/admin/products?${new URLSearchParams({ q, categoryId, page: String(page + 1) })}`}
              className="px-3 py-1.5 border border-dior-gray-200 label-dior text-[10px] hover:border-dior-black">
              &rarr;
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
