// Banderas dibujadas en SVG (los emojis de banderas no se ven en Windows). Idioma: es | en (Reino Unido) | fr | it.
export function Flag({ lang, className = 'h-[15px] w-[22px]' }: { lang: string; className?: string }) {
  const common = { viewBox: '0 0 60 40', className: `${className} rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.15)] block`, 'aria-hidden': true as const, focusable: false as const }
  if (lang === 'es') {
    return (
      <svg {...common}>
        <rect width="60" height="40" fill="#AA151B" />
        <rect y="10" width="60" height="20" fill="#F1BF00" />
      </svg>
    )
  }
  if (lang === 'fr') {
    return (
      <svg {...common}>
        <rect width="60" height="40" fill="#fff" />
        <rect width="20" height="40" fill="#0055A4" />
        <rect x="40" width="20" height="40" fill="#EF4135" />
      </svg>
    )
  }
  if (lang === 'it') {
    return (
      <svg {...common}>
        <rect width="60" height="40" fill="#fff" />
        <rect width="20" height="40" fill="#009246" />
        <rect x="40" width="20" height="40" fill="#CE2B37" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <rect width="60" height="40" fill="#012169" />
      <path d="M0 0L60 40M60 0L0 40" stroke="#fff" strokeWidth="8" />
      <path d="M0 0L60 40M60 0L0 40" stroke="#C8102E" strokeWidth="3" />
      <path d="M30 0V40M0 20H60" stroke="#fff" strokeWidth="14" />
      <path d="M30 0V40M0 20H60" stroke="#C8102E" strokeWidth="8" />
    </svg>
  )
}

export const LANG_NAMES: Record<string, string> = { es: 'Español', en: 'English', fr: 'Français', it: 'Italiano' }
