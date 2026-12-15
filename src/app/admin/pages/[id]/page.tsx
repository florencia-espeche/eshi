import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { PageForm } from '@/components/admin/PageForm'

export const dynamic = 'force-dynamic'

const PROTECTED_SLUGS = [
  'about', 'contact', 'shipping', 'privacy', 'size-guide',
  'stores', 'heritage', 'sustainability', 'careers', 'terms', 'cookies', 'accessibility',
]

export default async function EditPageAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { id: routeId } = await params
  await requireAdmin()

  const page = await prisma.page.findUnique({ where: { id: routeId } })
  if (!page) notFound()

  const initial = {
    id: page.id,
    slug: page.slug,
    title: page.title,
    titleEs: page.titleEs ?? '',
    titleFr: (page as any).titleFr ?? '',
    titleIt: (page as any).titleIt ?? '',
    content: page.content,
    contentEs: page.contentEs ?? '',
    contentFr: (page as any).contentFr ?? '',
    contentIt: (page as any).contentIt ?? '',
  }

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin / Paginas</p>
        <h1 className="font-display text-3xl font-light">Editar: {page.title}</h1>
      </div>
      <PageForm initial={initial} slugLocked={PROTECTED_SLUGS.includes(page.slug)} />
    </div>
  )
}
