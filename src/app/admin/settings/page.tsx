import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { SettingsEditor } from '@/components/admin/SettingsEditor'
import { DEFAULT_SITE_NAME } from '@/lib/site-name'

export const dynamic = 'force-dynamic'

export default async function AdminSettingsPage() {
  await requireAdmin()
  const s = await prisma.siteSettings.findUnique({ where: { id: 'singleton' } }).catch(() => null)
  const initial = {
    instagramUrl:        (s as any)?.instagramUrl  ?? '',
    facebookUrl:         (s as any)?.facebookUrl   ?? '',
    pinterestUrl:        (s as any)?.pinterestUrl  ?? '',
    youtubeUrl:          (s as any)?.youtubeUrl    ?? '',
    tiktokUrl:           (s as any)?.tiktokUrl     ?? '',
    footerCountryEn:     (s as any)?.footerCountryEn ?? '',
    footerCountryEs:     (s as any)?.footerCountryEs ?? '',
    footerCountryFr:     (s as any)?.footerCountryFr ?? '',
    footerCountryIt:     (s as any)?.footerCountryIt ?? '',
    supportEmail:        (s as any)?.supportEmail  ?? '',
    supportPhone:        (s as any)?.supportPhone  ?? '',
    siteName:            (s as any)?.siteName ?? DEFAULT_SITE_NAME,
    whatsappNumber:      (s as any)?.whatsappNumber ?? '',
    announcementEnabled: (s as any)?.announcementEnabled ?? true,
  }
  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Configuracion</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          Redes sociales, datos de contacto, barra de anuncio y ajustes generales del sitio.
        </p>
      </div>
      <SettingsEditor initial={initial} />
    </div>
  )
}
