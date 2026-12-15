import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { FooterEditor } from '@/components/admin/FooterEditor'

export const dynamic = 'force-dynamic'

export default async function AdminFooterPage() {
  await requireAdmin()
  const columns = await prisma.footerColumn.findMany({
    orderBy: { sortOrder: 'asc' },
    include: { links: { orderBy: { sortOrder: 'asc' } } },
  })
  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Footer</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          Gestiona las columnas de navegacion y los links del footer. EN, ES, FR e IT.
        </p>
      </div>
      <FooterEditor initialColumns={columns.map(c => ({
        ...c,
        titleEs: c.titleEs ?? '',
        titleFr: (c as any).titleFr ?? '',
        titleIt: (c as any).titleIt ?? '',
        links: c.links.map(l => ({ ...l, labelEs: l.labelEs ?? '', labelFr: (l as any).labelFr ?? '', labelIt: (l as any).labelIt ?? '' })),
      }))} />
    </div>
  )
}
