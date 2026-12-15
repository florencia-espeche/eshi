import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

export async function GET() {
  const guard = await requireAdminApi()
  if (guard) return guard
  const categories = await prisma.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true, name: true, slug: true, sortOrder: true,
      menuCard1Type: true, menuCard1Src: true, menuCard1Poster: true, menuCard1Label: true, menuCard1LabelEs: true, menuCard1LabelFr: true, menuCard1LabelIt: true, menuCard1Href: true,
      menuCard2Type: true, menuCard2Src: true, menuCard2Poster: true, menuCard2Label: true, menuCard2LabelEs: true, menuCard2LabelFr: true, menuCard2LabelIt: true, menuCard2Href: true,
      menuCard3Type: true, menuCard3Src: true, menuCard3Poster: true, menuCard3Label: true, menuCard3LabelEs: true, menuCard3LabelFr: true, menuCard3LabelIt: true, menuCard3Href: true,
      menuCard4Type: true, menuCard4Src: true, menuCard4Poster: true, menuCard4Label: true, menuCard4LabelEs: true, menuCard4LabelFr: true, menuCard4LabelIt: true, menuCard4Href: true,
    },
  })
  return NextResponse.json(categories)
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const body = await req.json()
  if (!body.id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const cat = await prisma.category.update({
    where: { id: body.id },
    data: {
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
  return NextResponse.json(cat)
}
