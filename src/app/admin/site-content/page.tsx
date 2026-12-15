import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { SiteContentEditor, type ContentRow } from '@/components/admin/SiteContentEditor'

export const dynamic = 'force-dynamic'

const EDITABLE_GROUPS = ['nav', 'cart', 'product', 'collection', 'account', 'auth', 'footer']

export default async function AdminSiteContentPage() {
  await requireAdmin()

  const rows = await prisma.siteContent.findMany({
    where: { group: { in: EDITABLE_GROUPS } },
    orderBy: { key: 'asc' },
  })

  const grouped: Record<string, ContentRow[]> = {}
  for (const g of EDITABLE_GROUPS) grouped[g] = []
  for (const r of rows) {
    if (!grouped[r.group]) grouped[r.group] = []
    grouped[r.group].push({ key: r.key, valueEn: r.valueEn, valueEs: r.valueEs, valueFr: (r as any).valueFr ?? '', valueIt: (r as any).valueIt ?? '' })
  }

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-6">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Textos del Sitio</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          Navegacion, carrito, producto, colecciones, cuenta, login y footer. El contenido de la Home
          se edita en su propia seccion.
        </p>
      </div>

      <SiteContentEditor initialRows={grouped} />
    </div>
  )
}
