import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

interface Params { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const { id: routeId } = await params
  const guard = await requireAdminApi()
  if (guard) return guard

  const category = await prisma.category.findUnique({
    where: { id: routeId },
    include: { parent: true, children: { orderBy: { sortOrder: 'asc' } } },
  })
  if (!category) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(category)
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id: routeId } = await params
  const guard = await requireAdminApi()
  if (guard) return guard

  const body = await req.json()

  const existing = await prisma.category.findUnique({ where: { id: routeId } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Prevent a category from being its own ancestor
  if (body.parentId === routeId) {
    return NextResponse.json({ error: 'A category cannot be its own parent' }, { status: 400 })
  }

  if (body.slug && body.slug !== existing.slug) {
    const slugTaken = await prisma.category.findUnique({ where: { slug: body.slug } })
    if (slugTaken) {
      return NextResponse.json({ error: 'A category with this slug already exists' }, { status: 409 })
    }
  }

  const category = await prisma.category.update({
    where: { id: routeId },
    data: {
      name:          body.name,
      slug:          body.slug,
      description:   body.description ?? null,
      nameEs:        body.nameEs ?? null,
      nameFr:        body.nameFr || null,
      nameIt:        body.nameIt || null,
      descriptionEs: body.descriptionEs ?? null,
      descriptionFr: body.descriptionFr || null,
      descriptionIt: body.descriptionIt || null,
      sortOrder:     body.sortOrder ?? 0,
      parentId:      body.parentId ?? null,

      heroImage1: body.heroImage1 ?? null,
      heroImage2: body.heroImage2 ?? null,
      heroVideo1: body.heroVideo1 ?? null,
      heroVideo2: body.heroVideo2 ?? null,

      menuCard1Type: body.menuCard1Type ?? null, menuCard1Src: body.menuCard1Src ?? null,
      menuCard1Poster: body.menuCard1Poster ?? null, menuCard1Label: body.menuCard1Label ?? null,
      menuCard1LabelEs: body.menuCard1LabelEs ?? null, menuCard1Href: body.menuCard1Href ?? null,
      menuCard1LabelFr: body.menuCard1LabelFr || null, menuCard1LabelIt: body.menuCard1LabelIt || null,

      menuCard2Type: body.menuCard2Type ?? null, menuCard2Src: body.menuCard2Src ?? null,
      menuCard2Poster: body.menuCard2Poster ?? null, menuCard2Label: body.menuCard2Label ?? null,
      menuCard2LabelEs: body.menuCard2LabelEs ?? null, menuCard2Href: body.menuCard2Href ?? null,
      menuCard2LabelFr: body.menuCard2LabelFr || null, menuCard2LabelIt: body.menuCard2LabelIt || null,

      menuCard3Type: body.menuCard3Type ?? null, menuCard3Src: body.menuCard3Src ?? null,
      menuCard3Poster: body.menuCard3Poster ?? null, menuCard3Label: body.menuCard3Label ?? null,
      menuCard3LabelEs: body.menuCard3LabelEs ?? null, menuCard3Href: body.menuCard3Href ?? null,
      menuCard3LabelFr: body.menuCard3LabelFr || null, menuCard3LabelIt: body.menuCard3LabelIt || null,

      menuCard4Type: body.menuCard4Type ?? null, menuCard4Src: body.menuCard4Src ?? null,
      menuCard4Poster: body.menuCard4Poster ?? null, menuCard4Label: body.menuCard4Label ?? null,
      menuCard4LabelEs: body.menuCard4LabelEs ?? null, menuCard4Href: body.menuCard4Href ?? null,
      menuCard4LabelFr: body.menuCard4LabelFr || null, menuCard4LabelIt: body.menuCard4LabelIt || null,
    },
  })

  revalidatePath('/', 'layout')

  return NextResponse.json(category)
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id: routeId } = await params
  const guard = await requireAdminApi()
  if (guard) return guard

  const existing = await prisma.category.findUnique({
    where: { id: routeId },
    include: { children: true, products: { select: { id: true }, take: 1 } },
  })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (existing.children.length > 0) {
    revalidatePath('/', 'layout')
    return NextResponse.json(
      { error: `Cannot delete: this category has ${existing.children.length} sub-category(ies). Delete or move them first.` },
      { status: 409 },
    )
  }
  if (existing.products.length > 0) {
    revalidatePath('/', 'layout')
    return NextResponse.json(
      { error: 'Cannot delete: this category still has products assigned. Move or delete them first.' },
      { status: 409 },
    )
  }

  await prisma.category.delete({ where: { id: routeId } })
  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: true })
}
