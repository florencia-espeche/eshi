import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { CategoryForm } from '@/components/admin/CategoryForm'

export const dynamic = 'force-dynamic'

export default async function NewCategoryPage({
searchParams,
}: {
  searchParams: Promise<{ parentId?: string }>
}) {
  const _sp = await searchParams
  await requireAdmin()

  const categories = await prisma.category.findMany({
    select: { id: true, name: true, slug: true, parentId: true },
    orderBy: { name: 'asc' },
  })

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin / Categorias</p>
        <h1 className="font-display text-3xl font-light">Nueva Categoria</h1>
      </div>
      <CategoryForm categories={categories} defaultParentId={_sp.parentId} />
    </div>
  )
}
