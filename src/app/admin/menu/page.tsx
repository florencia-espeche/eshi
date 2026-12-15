import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { MenuEditor } from '@/components/admin/MenuEditor'

export const dynamic = 'force-dynamic'

const CARD_FIELDS = {
  select: {
    id: true, name: true, slug: true, parentId: true,
    menuCard1Type: true, menuCard1Src: true, menuCard1Poster: true, menuCard1Label: true, menuCard1LabelEs: true, menuCard1LabelFr: true, menuCard1LabelIt: true, menuCard1Href: true,
    menuCard2Type: true, menuCard2Src: true, menuCard2Poster: true, menuCard2Label: true, menuCard2LabelEs: true, menuCard2LabelFr: true, menuCard2LabelIt: true, menuCard2Href: true,
    menuCard3Type: true, menuCard3Src: true, menuCard3Poster: true, menuCard3Label: true, menuCard3LabelEs: true, menuCard3LabelFr: true, menuCard3LabelIt: true, menuCard3Href: true,
    menuCard4Type: true, menuCard4Src: true, menuCard4Poster: true, menuCard4Label: true, menuCard4LabelEs: true, menuCard4LabelFr: true, menuCard4LabelIt: true, menuCard4Href: true,
  }
}

export default async function AdminMenuPage() {
  await requireAdmin()

  // Fetch ALL categories with their card fields + parent name for display
  const allCats = await prisma.category.findMany({
    orderBy: [{ parentId: 'asc' }, { name: 'asc' }],
    select: {
      ...CARD_FIELDS.select,
      parent: { select: { name: true, slug: true } },
    },
  })

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Mega-Menu</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          Edita las 4 cards de la grilla 2×2 para cada categoria y subcategoria.
          Las cards aparecen en el panel derecho cuando el usuario selecciona esa categoria.
        </p>
      </div>
      <MenuEditor initialCategories={allCats as any} />
    </div>
  )
}
