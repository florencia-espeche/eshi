import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { CategoryTreeView } from '@/components/admin/CategoryTreeView'

export const dynamic = 'force-dynamic'

export default async function AdminCategoriesPage() {
  await requireAdmin()

  const categories = await prisma.category.findMany({
    select: {
      id: true, name: true, nameEs: true, slug: true,
      sortOrder: true, parentId: true,
    },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })

  const tree = categories.map(c => ({ ...c, children: [] as any[] }))

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Categorias</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          Arbol completo de categorias y sub-categorias. Hace click en una fila para expandirla.
        </p>
      </div>

      <CategoryTreeView initialCategories={tree} />
    </div>
  )
}
