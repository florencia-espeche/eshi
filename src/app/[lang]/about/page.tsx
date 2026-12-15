import { notFound } from 'next/navigation'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getPage } from '@/lib/pages'
import { StaticPageLayout } from '@/components/pages/StaticPageLayout'
import { pick4 } from '@/i18n/pick'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const page = await getPage('about', lang)
  return { title: page?.title ?? 'About' }
}

export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const page = await getPage('about', lang)
  if (!page) notFound()

  return (
    <StaticPageLayout
      eyebrow={pick4(lang, 'La Maison', 'The House', 'La Maison', 'La Maison')}
      title={page.title}
      content={page.content}
    />
  )
}
