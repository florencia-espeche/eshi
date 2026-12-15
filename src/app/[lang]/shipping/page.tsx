import { notFound } from 'next/navigation'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getPage } from '@/lib/pages'
import { StaticPageLayout } from '@/components/pages/StaticPageLayout'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const page = await getPage('shipping', lang)
  return { title: page?.title ?? 'Shipping & Returns' }
}

export default async function ShippingPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const page = await getPage('shipping', lang)
  if (!page) notFound()

  return (
    <StaticPageLayout
      eyebrow={lang === 'es' ? 'Informacion de Servicio' : 'Service Information'}
      title={page.title}
      content={page.content}
    />
  )
}
