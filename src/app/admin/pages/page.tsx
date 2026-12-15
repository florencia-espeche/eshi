import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { PageListView } from '@/components/admin/PageListView'
import { DEFAULT_PAGES } from '@/lib/default-pages'

export const dynamic = 'force-dynamic'

export default async function AdminPagesPage() {
  await requireAdmin()

  // Materialise any page that only exists as built-in copy, so it shows up
  // here and becomes editable. Runs once — afterwards the rows are real.
  const existing = await prisma.page.findMany({ select: { slug: true } }).catch(() => [])
  const have = new Set(existing.map(p => p.slug))
  const missing = Object.entries(DEFAULT_PAGES).filter(([slug]) => !have.has(slug))

  if (missing.length > 0) {
    await Promise.all(missing.map(([slug, def]) =>
      prisma.page.create({
        data: {
          slug,
          title:     def.title,
          titleEs:   def.titleEs,
          content:   def.content,
          contentEs: def.contentEs,
        },
      }).catch(() => null)
    ))
  }

  const pages = await prisma.page.findMany({
    select: { id: true, slug: true, title: true, titleEs: true, updatedAt: true },
    orderBy: { slug: 'asc' },
  })

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Paginas</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          Contenido de about, contacto, envios, privacidad, terminos y demas paginas estaticas, bilingue.
        </p>
      </div>

      <PageListView initialPages={pages.map(p => ({ ...p, updatedAt: p.updatedAt.toISOString() }))} />
    </div>
  )
}
