import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

export async function GET() {
  const guard = await requireAdminApi()
  if (guard) return guard

  const pages = await prisma.page.findMany({ orderBy: { slug: 'asc' } })
  return NextResponse.json(pages)
}

export async function POST(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const body = await req.json()

  if (!body.slug || !body.title || !body.content) {
    return NextResponse.json({ error: 'slug, title and content are required' }, { status: 400 })
  }

  const existing = await prisma.page.findUnique({ where: { slug: body.slug } })
  if (existing) {
    return NextResponse.json({ error: 'A page with this slug already exists' }, { status: 409 })
  }

  const page = await prisma.page.create({
    data: {
      slug:      body.slug,
      title:     body.title,
      titleEs:   body.titleEs ?? null,
      titleFr:   body.titleFr || null,
      titleIt:   body.titleIt || null,
      content:   body.content,
      contentEs: body.contentEs ?? null,
      contentFr: body.contentFr || null,
      contentIt: body.contentIt || null,
    },
  })

  revalidatePath('/', 'layout')

  return NextResponse.json(page, { status: 201 })
}
