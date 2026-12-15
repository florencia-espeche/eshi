import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

export async function GET() {
  const guard = await requireAdminApi()
  if (guard) return guard

  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })
  return NextResponse.json(categories)
}

export async function POST(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const body = await req.json()

  if (!body.name || !body.slug) {
    return NextResponse.json({ error: 'name and slug are required' }, { status: 400 })
  }

  const existing = await prisma.category.findUnique({ where: { slug: body.slug } })
  if (existing) {
    return NextResponse.json({ error: 'A category with this slug already exists' }, { status: 409 })
  }

  const category = await prisma.category.create({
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

  return NextResponse.json(category, { status: 201 })
}
