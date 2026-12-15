export const locales = ['en', 'es', 'fr', 'it'] as const
export type Locale = typeof locales[number]
export const defaultLocale: Locale = 'en'

export function isValidLocale(lang: string): lang is Locale {
  return locales.includes(lang as Locale)
}

// Normaliza el idioma recibido por query/body (por ejemplo desde la app mobile).
// Cualquier valor desconocido cae en `fallback`.
export function parseLocale(value: string | null | undefined, fallback: Locale = 'es'): Locale {
  return value && isValidLocale(value) ? value : fallback
}
