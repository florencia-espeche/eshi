import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { HomepageEditor } from '@/components/admin/HomepageEditor'
import type { SectionData } from '@/components/admin/SectionBlock'

export const dynamic = 'force-dynamic'

export default async function AdminHomepagePage() {
  await requireAdmin()

  const rows = await prisma.homeSection.findMany()

  const initialSections: Record<string, SectionData> = {}
  for (const r of rows) {
    initialSections[r.key] = {
      key: r.key,
      mediaUrl: r.mediaUrl ?? '',
      posterUrl: r.posterUrl ?? '',
      eyebrowEn: r.eyebrowEn ?? '', eyebrowEs: r.eyebrowEs ?? '', eyebrowFr: (r as any).eyebrowFr ?? '', eyebrowIt: (r as any).eyebrowIt ?? '',
      titleEn: r.titleEn ?? '',     titleEs: r.titleEs ?? '', titleFr: (r as any).titleFr ?? '', titleIt: (r as any).titleIt ?? '',
      bodyEn: r.bodyEn ?? '',       bodyEs: r.bodyEs ?? '', bodyFr: (r as any).bodyFr ?? '', bodyIt: (r as any).bodyIt ?? '',
      linkHref: r.linkHref ?? '',
      linkLabelEn: r.linkLabelEn ?? '', linkLabelEs: r.linkLabelEs ?? '', linkLabelFr: (r as any).linkLabelFr ?? '', linkLabelIt: (r as any).linkLabelIt ?? '',
    }
  }

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-6">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Homepage</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          Edita el contenido y la media de las 14 secciones de la pagina de inicio. El orden de las secciones es fijo.
        </p>
      </div>

      <HomepageEditor initialSections={initialSections} />
    </div>
  )
}
