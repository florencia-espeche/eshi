import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { CategoryForm } from '@/components/admin/CategoryForm'

export const dynamic = 'force-dynamic'

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: routeId } = await params
  await requireAdmin()

  const [category, categories] = await Promise.all([
    prisma.category.findUnique({ where: { id: routeId } }),
    prisma.category.findMany({
      select: { id: true, name: true, slug: true, parentId: true },
      orderBy: { name: 'asc' },
    }),
  ])

  if (!category) notFound()

  const initial = {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description ?? '',
    nameEs: category.nameEs ?? '',
    nameFr: (category as any).nameFr ?? '',
    nameIt: (category as any).nameIt ?? '',
    descriptionEs: category.descriptionEs ?? '',
    descriptionFr: (category as any).descriptionFr ?? '',
    descriptionIt: (category as any).descriptionIt ?? '',
    sortOrder: category.sortOrder,
    parentId: category.parentId ?? '',

    heroImage1: category.heroImage1 ?? '',
    heroImage2: category.heroImage2 ?? '',
    heroVideo1: category.heroVideo1 ?? '',
    heroVideo2: category.heroVideo2 ?? '',

    menuCard1Type:   (category.menuCard1Type ?? '') as 'image' | 'video' | '',
    menuCard1Src:    category.menuCard1Src ?? '',
    menuCard1Poster: category.menuCard1Poster ?? '',
    menuCard1Label:  category.menuCard1Label ?? '',
    menuCard1LabelEs:category.menuCard1LabelEs ?? '',
    menuCard1LabelFr:(category as any).menuCard1LabelFr ?? '',
    menuCard1LabelIt:(category as any).menuCard1LabelIt ?? '',
    menuCard1Href:   category.menuCard1Href ?? '',

    menuCard2Type:   (category.menuCard2Type ?? '') as 'image' | 'video' | '',
    menuCard2Src:    category.menuCard2Src ?? '',
    menuCard2Poster: category.menuCard2Poster ?? '',
    menuCard2Label:  category.menuCard2Label ?? '',
    menuCard2LabelEs:category.menuCard2LabelEs ?? '',
    menuCard2LabelFr:(category as any).menuCard2LabelFr ?? '',
    menuCard2LabelIt:(category as any).menuCard2LabelIt ?? '',
    menuCard2Href:   category.menuCard2Href ?? '',

    menuCard3Type:   (category.menuCard3Type ?? '') as 'image' | 'video' | '',
    menuCard3Src:    category.menuCard3Src ?? '',
    menuCard3Poster: category.menuCard3Poster ?? '',
    menuCard3Label:  category.menuCard3Label ?? '',
    menuCard3LabelEs:category.menuCard3LabelEs ?? '',
    menuCard3LabelFr:(category as any).menuCard3LabelFr ?? '',
    menuCard3LabelIt:(category as any).menuCard3LabelIt ?? '',
    menuCard3Href:   category.menuCard3Href ?? '',

    menuCard4Type:   (category.menuCard4Type ?? '') as 'image' | 'video' | '',
    menuCard4Src:    category.menuCard4Src ?? '',
    menuCard4Poster: category.menuCard4Poster ?? '',
    menuCard4Label:  category.menuCard4Label ?? '',
    menuCard4LabelEs:category.menuCard4LabelEs ?? '',
    menuCard4LabelFr:(category as any).menuCard4LabelFr ?? '',
    menuCard4LabelIt:(category as any).menuCard4LabelIt ?? '',
    menuCard4Href:   category.menuCard4Href ?? '',
  }

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin / Categorias</p>
        <h1 className="font-display text-3xl font-light">Editar: {category.name}</h1>
      </div>
      <CategoryForm initial={initial} categories={categories} />
    </div>
  )
}
