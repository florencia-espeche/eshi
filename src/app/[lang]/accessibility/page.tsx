import { notFound } from 'next/navigation'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getSiteName } from '@/lib/site-name'
import { getPage } from '@/lib/pages'
import { StaticPageLayout } from '@/components/pages/StaticPageLayout'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const siteName = await getSiteName()
  const page = await getPage('accessibility', lang)
  return { title: page?.title ?? 'accessibility' }
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const [page, siteName] = await Promise.all([
    getPage('accessibility', lang),
    getSiteName(),
  ])
  if (!page) notFound()
  return <StaticPageLayout eyebrow={siteName} title={page.title} content={page.content} />
}
