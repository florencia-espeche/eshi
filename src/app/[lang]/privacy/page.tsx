import { notFound } from 'next/navigation'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getPage } from '@/lib/pages'
import { StaticPageLayout } from '@/components/pages/StaticPageLayout'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const page = await getPage('privacy', lang)
  return { title: page?.title ?? 'Privacy Policy' }
}

export default async function PrivacyPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const page = await getPage('privacy', lang)
  if (!page) notFound()

  return (
    <StaticPageLayout
      eyebrow={lang === 'es' ? 'Legal' : 'Legal'}
      title={page.title}
      content={page.content}
    />
  )
}
