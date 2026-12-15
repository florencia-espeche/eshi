import { trField } from '@/i18n/fields'
import Link from 'next/link'
import { NewsletterForm } from './NewsletterForm'
import type { Locale } from '@/i18n/config'
import { getFooterColumns, getSiteSettings } from '@/lib/footer-data'
import { DEFAULT_SITE_NAME } from '@/lib/site-name'
import { resolveBrand } from '@/lib/resolve-brand'

interface FooterDict {
  subscribeDesc: string
  emailPlaceholder: string
  subscribe: string
  allRightsReserved: string
}

const DICT: Record<Locale, FooterDict> = {
  en: {
    subscribeDesc:    'Subscribe to receive our latest news',
    emailPlaceholder: 'Your email address',
    subscribe:        'Subscribe',
    allRightsReserved:'All rights reserved.',
  },
  es: {
    subscribeDesc:    'Suscribite para recibir nuestras ultimas novedades',
    emailPlaceholder: 'Tu direccion de email',
    subscribe:        'Suscribirse',
    allRightsReserved:'Todos los derechos reservados.',
  },
  fr: {
    subscribeDesc:    'Inscrivez-vous pour recevoir nos dernières nouveautés',
    emailPlaceholder: 'Votre adresse e-mail',
    subscribe:        "S'inscrire",
    allRightsReserved:'Tous droits réservés.',
  },
  it: {
    subscribeDesc:    'Iscriviti per ricevere le nostre ultime novità',
    emailPlaceholder: 'Il tuo indirizzo e-mail',
    subscribe:        'Iscriviti',
    allRightsReserved:'Tutti i diritti riservati.',
  },
}

const SOCIAL_FIELDS = [
  { key: 'instagramUrl', label: 'Instagram', icon: 'IG' },
  { key: 'facebookUrl',  label: 'Facebook',  icon: 'FB' },
  { key: 'pinterestUrl', label: 'Pinterest', icon: 'PI' },
  { key: 'youtubeUrl',   label: 'YouTube',   icon: 'YT' },
  { key: 'tiktokUrl',    label: 'TikTok',    icon: 'TT' },
] as const

export async function Footer({ lang = 'en', siteName = DEFAULT_SITE_NAME }: { lang?: Locale; siteName?: string }) {
  const d = DICT[lang] ?? DICT.en
  const l = (path: string) => `/${lang}${path}`

  const [columns, settings] = await Promise.all([getFooterColumns(lang), getSiteSettings()])

  const social = SOCIAL_FIELDS
    .map(s => ({ ...s, url: settings?.[s.key] as string | null | undefined }))
    .filter(s => !!s.url)

  const DEFAULT_COUNTRY: Record<string, string> = {
    es: 'Argentina - Espanol', en: 'United Kingdom - English', fr: 'France - Français', it: 'Italia - Italiano',
  }
  const country = trField<string | null>(settings, 'footerCountry', lang, 'footerCountryEn')
    || (DEFAULT_COUNTRY[lang] ?? DEFAULT_COUNTRY.en)

  return (
    <footer className="bg-dior-black text-white">
      <div className="max-w-8xl mx-auto px-6 md:px-10 lg:px-16 py-16 md:py-20">

        {/* Columns */}
        {columns.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10 md:gap-8 lg:gap-16">
            {columns.map(col => (
              <div key={col.title}>
                <p className="label-dior text-[9px] text-dior-gray-400 mb-6 tracking-[0.3em]">
                  {resolveBrand(col.title, siteName)}
                </p>
                <ul className="space-y-3.5">
                  {col.links.map(link => (
                    <li key={link.label}>
                      <Link href={l(link.href)}
                        className="font-body text-[13px] text-dior-gray-300 hover:text-white transition-colors duration-200">
                        {resolveBrand(link.label, siteName)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {/* Divider row */}
        <div className="border-t border-dior-gray-800 mt-16 pt-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">

            {/* Logo */}
            <div className="text-center md:text-left">
              <p className="font-display text-3xl tracking-[0.4em] font-light uppercase">{siteName}</p>
              <p className="label-dior text-[9px] text-dior-gray-500 mt-2 tracking-[0.2em]">
                {siteName}
              </p>
            </div>

            {/* Newsletter */}
            <NewsletterForm
              lang={lang}
              subscribeDesc={d.subscribeDesc}
              emailPlaceholder={d.emailPlaceholder}
              subscribeLabel={d.subscribe}
            />

            {/* Social */}
            {social.length > 0 && (
              <div className="flex items-center gap-5">
                {social.map(s => (
                  <a key={s.key} href={s.url!} target="_blank" rel="noopener noreferrer"
                    aria-label={s.label}
                    className="label-dior text-[9px] text-dior-gray-500 hover:text-white transition-colors tracking-[0.1em]">
                    {s.icon}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-8 border-t border-dior-gray-800 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="font-body text-[11px] text-dior-gray-600">
            &copy; {new Date().getFullYear()} {siteName}. {d.allRightsReserved}
          </p>
          <p className="font-body text-[11px] text-dior-gray-600">
            {country}
          </p>
        </div>

      </div>
    </footer>
  )
}
