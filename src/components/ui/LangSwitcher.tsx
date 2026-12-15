'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Locale } from '@/i18n/config'

export function LangSwitcher({ currentLang }: { currentLang: Locale }) {
  const pathname = usePathname()

  // Replace current lang prefix with the other
  const getHref = (lang: Locale) => {
    const segments = pathname.split('/')
    segments[1] = lang
    return segments.join('/')
  }

  return (
    <div className="flex items-center gap-1">
      {(['en', 'es'] as Locale[]).map((lang, i) => (
        <span key={lang} className="flex items-center gap-1">
          {i > 0 && <span className="text-dior-gray-300 text-[9px]">|</span>}
          <Link
            href={getHref(lang)}
            className={`label-dior text-[9px] tracking-[0.15em] transition-colors ${
              currentLang === lang
                ? 'text-dior-black'
                : 'text-dior-gray-400 hover:text-dior-black'
            }`}>
            {lang.toUpperCase()}
          </Link>
        </span>
      ))}
    </div>
  )
}
