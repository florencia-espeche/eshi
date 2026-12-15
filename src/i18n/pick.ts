// Elige el texto según el idioma del sitio (es | en | fr | it). Cualquier otro valor usa inglés.
export function pick4(lang: string | undefined, es: string, en: string, fr: string, it: string): string {
  if (lang === 'es') return es
  if (lang === 'fr') return fr
  if (lang === 'it') return it
  return en
}
