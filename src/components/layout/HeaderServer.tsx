import { getAllCategories } from '@/lib/categories'
import { HeaderClient } from './HeaderClient'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'
import { DEFAULT_SITE_NAME } from '@/lib/site-name'

export async function Header({ lang, dict, siteName = DEFAULT_SITE_NAME }: { lang: Locale; dict: Dictionary['nav']; siteName?: string }) {
  const categories = await getAllCategories(lang)
  return <HeaderClient categories={categories} lang={lang} dict={dict} siteName={siteName} />
}
