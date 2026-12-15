import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { ProductForm } from '@/components/admin/ProductForm'

export const dynamic = 'force-dynamic'

export default async function NewProductPage() {
  await requireAdmin()

  const categories = await prisma.category.findMany({
    select: { id: true, name: true, slug: true, parentId: true },
    orderBy: { name: 'asc' },
  })

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin / Productos</p>
        <h1 className="font-display text-3xl font-light">Nuevo Producto</h1>
      </div>
      <ProductForm categories={categories} />
    </div>
  )
}
