import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

interface Params { params: Promise<{ id: string }> }

// Slugs wired into the live site (footer links, static routes under [lang]/).
// Deleting these would 404 a real page, so we block it; the admin can still
// edit their content freely, just not remove the row entirely.
const PROTECTED_SLUGS = [
  'about', 'contact', 'shipping', 'privacy', 'size-guide',
  'stores', 'heritage', 'sustainability', 'careers', 'terms', 'cookies', 'accessibility',
]

export async function GET(_req: NextRequest, { params }: Params) {
  const { id: routeId } = await params
  const guard = await requireAdminApi()
  if (guard) return guard

  const page = await prisma.page.findUnique({ where: { id: routeId } })
  if (!page) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(page)
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id: routeId } = await params
  const guard = await requireAdminApi()
  if (guard) return guard

  const body = await req.json()

  const existing = await prisma.page.findUnique({ where: { id: routeId } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (body.slug && body.slug !== existing.slug) {
    if (PROTECTED_SLUGS.includes(existing.slug)) {
      revalidatePath('/', 'layout')
      return NextResponse.json(
        { error: `El slug "${existing.slug}" esta enlazado desde el sitio (footer/rutas) y no se puede cambiar.` },
        { status: 409 },
      )
    }
    const slugTaken = await prisma.page.findUnique({ where: { slug: body.slug } })
    if (slugTaken) {
      return NextResponse.json({ error: 'A page with this slug already exists' }, { status: 409 })
    }
  }

  const page = await prisma.page.update({
    where: { id: routeId },
    data: {
      slug:      body.slug ?? existing.slug,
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

  return NextResponse.json(page)
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id: routeId } = await params
  const guard = await requireAdminApi()
  if (guard) return guard

  const existing = await prisma.page.findUnique({ where: { id: routeId } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (PROTECTED_SLUGS.includes(existing.slug)) {
    revalidatePath('/', 'layout')
    return NextResponse.json(
      { error: `La pagina "${existing.slug}" esta enlazada desde el sitio (footer/rutas) y no se puede eliminar. Podes editar su contenido en su lugar.` },
      { status: 409 },
    )
  }

  await prisma.page.delete({ where: { id: routeId } })
  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: true })
}
