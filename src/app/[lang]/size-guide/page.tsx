import { isValidLocale, defaultLocale } from '@/i18n/config'
import { SizeGuidePage } from '@/components/pages/SizeGuidePage'
import { getSiteName } from '@/lib/site-name'
import { pick4 } from '@/i18n/pick'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const siteName = await getSiteName()
  return { title: pick4(lang, `Guia de Talles - ${siteName}`, `Size Guide - ${siteName}`, `Guide des tailles - ${siteName}`, `Guida alle taglie - ${siteName}`) }
}

export default async function SizeGuidePage_({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  return <SizeGuidePage lang={lang} />
}
