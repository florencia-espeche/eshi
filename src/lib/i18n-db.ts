import type { Locale } from '@/i18n/config'
import { trField } from '@/i18n/fields'

// Return localized name/description from a DB record (Category or Product)
export function localizeCategory<T extends { name: string; description?: string | null }>(
  cat: T, lang: Locale,
): T {
  return {
    ...cat,
    name:        trField<string>(cat, 'name', lang),
    description: trField<string | null | undefined>(cat, 'description', lang),
  }
}

export function localizeProduct<T extends { name: string; description?: string | null }>(
  product: T, lang: Locale,
): T {
  return {
    ...product,
    name:        trField<string>(product, 'name', lang),
    description: trField<string | null | undefined>(product, 'description', lang),
  }
}

export function localizeMany<T>(items: T[], lang: Locale, fn: (item: T, lang: Locale) => T): T[] {
  return items.map(item => fn(item, lang))
}
