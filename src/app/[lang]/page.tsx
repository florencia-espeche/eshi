import Link from 'next/link'
import Image from 'next/image'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { formatPrice } from '@/lib/utils'
import { usdToArs } from '@/lib/exchange-rate'
import { getDbDictionary } from '@/lib/site-content'
import { getHomeSections, type HomeSectionContent } from '@/lib/home-sections'
import { getSiteName } from '@/lib/site-name'
import { resolveBrandOpt } from '@/lib/resolve-brand'
import { isValidLocale, defaultLocale } from '@/i18n/config'

async function getFeatured() {
  return safeQuery(() => prisma.product.findMany({
    where: { featured: true }, take: 4,
    orderBy: { createdAt: 'desc' },
    include: { images: { orderBy: { position: 'asc' }, take: 2 } },
  }), [])
}

function Gap({ icon, section, lang, rd }: { icon?: boolean; section: HomeSectionContent; lang: string; rd: (t: string | null | undefined) => string | null | undefined }) {
  return (
    <div className="bg-white flex flex-col items-center justify-center text-center px-8 md:px-32 lg:px-56 xl:px-72 py-28 md:py-36">
      {icon && (
        <div className="mb-8 opacity-40">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <path d="M16 4C16 4 12 8 12 12C12 16 14 18 16 18C18 18 20 16 20 12C20 8 16 4 16 4Z" fill="currentColor" opacity="0.5"/>
            <path d="M16 18C16 18 10 20 8 24C6 28 8 30 10 30C12 30 14 28 16 26C18 28 20 30 22 30C24 30 26 28 24 24C22 20 16 18 16 18Z" fill="currentColor" opacity="0.5"/>
            <path d="M8 12C6 10 4 10 4 12C4 14 6 16 10 14Z" fill="currentColor" opacity="0.35"/>
            <path d="M24 12C26 10 28 10 28 12C28 14 26 16 22 14Z" fill="currentColor" opacity="0.35"/>
          </svg>
        </div>
      )}
      {section.body && (
        <p className="font-display text-lg sm:text-xl md:text-2xl lg:text-3xl font-light text-black max-w-xl leading-[1.55] md:leading-[1.5] lg:leading-[1.45] mb-10 tracking-[0.01em]">
          {rd(section.body)}
        </p>
      )}
      {section.linkHref && section.linkLabel && (
        <Link href={`/${lang}${section.linkHref}`}
          className="font-body text-[11px] tracking-[0.25em] uppercase text-black border-b border-black pb-0.5 hover:opacity-50 transition-opacity">
          {section.linkLabel}
        </Link>
      )}
    </div>
  )
}

function VideoSection({ section, lang, fallbackMp4, rd }: { section: HomeSectionContent; lang: string; fallbackMp4?: string; rd: (t: string | null | undefined) => string | null | undefined }) {
  const btn = "inline-flex items-center justify-center font-body text-[10px] tracking-[0.25em] uppercase px-14 py-5 border border-white text-white hover:bg-white hover:text-black transition-colors duration-300"
  return (
    <section className="relative w-full bg-black" style={{ height: '100vh' }}>
      {section.mediaUrl && (
        <video autoPlay muted loop playsInline poster={section.posterUrl ?? undefined}
          className="absolute inset-0 w-full h-full object-cover">
          <source src={section.mediaUrl} type="video/webm" />
          {fallbackMp4 && <source src={fallbackMp4} type="video/mp4" />}
        </video>
      )}
      <div className="absolute inset-0 bg-black/20" />
      <div className="absolute inset-0 flex flex-col items-center justify-end pb-20 text-white text-center px-6">
        {section.eyebrow && <p className="font-body text-[10px] tracking-[0.45em] uppercase text-white/55 mb-5">{rd(section.eyebrow)}</p>}
        {section.title   && <h2 className="font-display text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-light tracking-[0.04em] leading-[1.12] sm:leading-[1.1] md:leading-[1.05] lg:leading-[1.02] mb-8 md:mb-12 break-words">{rd(section.title)}</h2>}
        {section.linkHref && section.linkLabel && (
          <Link href={`/${lang}${section.linkHref}`} className={btn}>{section.linkLabel}</Link>
        )}
      </div>
    </section>
  )
}

function ImageSection({ section, lang, alt, rd }: { section: HomeSectionContent; lang: string; alt: string; rd: (t: string | null | undefined) => string | null | undefined }) {
  const btn = "inline-flex items-center justify-center font-body text-[10px] tracking-[0.25em] uppercase px-14 py-5 border border-white text-white hover:bg-white hover:text-black transition-colors duration-300"
  return (
    <section className="relative w-full bg-black" style={{ height: '100vh' }}>
      {section.mediaUrl && (
        <Image src={section.mediaUrl} alt={alt} fill priority className="object-cover object-center" sizes="100vw" />
      )}
      <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 55%)' }} />
      <div className="absolute inset-0 flex flex-col items-center justify-end pb-20 text-white text-center px-6">
        {section.eyebrow && <p className="font-body text-[10px] tracking-[0.45em] uppercase text-white/55 mb-5">{rd(section.eyebrow)}</p>}
        {section.title   && <h2 className="font-display text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-light tracking-[0.04em] leading-[1.12] sm:leading-[1.1] md:leading-[1.05] lg:leading-[1.02] mb-8 md:mb-12 break-words">{rd(section.title)}</h2>}
        {section.linkHref && section.linkLabel && (
          <Link href={`/${lang}${section.linkHref}`} className={btn}>{section.linkLabel}</Link>
        )}
      </div>
    </section>
  )
}

const EMPTY_SECTION: HomeSectionContent = {
  mediaUrl: null, posterUrl: null, eyebrow: null, title: null, body: null, linkHref: null, linkLabel: null,
}

export default async function HomePage({
  params, searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ unsubscribed?: string }>
}) {
  const { lang: _pLang } = await params
  const _sp = await searchParams
  const unsubscribed = _sp.unsubscribed
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale

  // Run all independent fetches in parallel instead of one-after-another.
  // Sequentially these added up to the full round-trip of every query;
  // in parallel the page waits only for the slowest one.
  const [arsRate, dict, siteName, products, sections] = await Promise.all([
    lang === 'es' ? usdToArs(1).catch(() => 1000) : Promise.resolve(1),
    getDbDictionary(lang as any),
    getSiteName(),
    getFeatured(),
    getHomeSections(lang as any),
  ])
  const d = dict.home
  const s = (key: string) => sections[key] ?? EMPTY_SECTION

  // Resolve brand placeholders / legacy brand word in DB-driven section copy
  const rd = (text: string | null | undefined) => resolveBrandOpt(text, siteName)

  const btn = "inline-flex items-center justify-center font-body text-[10px] tracking-[0.25em] uppercase px-14 py-5 transition-colors duration-300"
  const hero = s('hero')

  return (
    <div className="bg-white overflow-x-hidden w-full">

      {/* Unsubscribe confirmation banner */}
      {unsubscribed === 'ok' && (
        <div className="bg-green-50 border-b border-green-200 px-6 py-3 text-center">
          <p className="font-body text-sm text-green-700">
            {lang === 'es'
              ? 'Te has desuscripto correctamente del newsletter.'
              : 'You have been successfully unsubscribed from our newsletter.'}
          </p>
        </div>
      )}
      {unsubscribed === 'invalid' && (
        <div className="bg-red-50 border-b border-red-200 px-6 py-3 text-center">
          <p className="font-body text-sm text-red-700">
            {lang === 'es' ? 'Link de desuscripción inválido.' : 'Invalid unsubscribe link.'}
          </p>
        </div>
      )}

      {/* 1 VIDEO HERO */}
      <section className="relative w-full bg-black" style={{ height: '100vh' }}>
        {hero.mediaUrl && (
          <video autoPlay muted loop playsInline poster={hero.posterUrl ?? undefined}
            className="absolute inset-0 w-full h-full object-cover">
            <source src={hero.mediaUrl} type="video/webm" />
            <source src="https://cdn.dior.com/couture/uploads/inspirations/videos/mp4/000/038/813/6791d94f93a18/original/FW26_DIOR_RTW_LAUNCH_FILM_16-9.mp4" type="video/mp4" />
          </video>
        )}
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-20 text-white text-center px-6">
          {hero.eyebrow && <p className="font-body text-[10px] tracking-[0.45em] uppercase text-white/55 mb-5">{rd(hero.eyebrow)}</p>}
          {hero.title   && <h1 className="font-display text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-light tracking-[0.05em] leading-[1.12] sm:leading-[1.1] md:leading-[1.05] lg:leading-[1.02] mb-8 md:mb-12 break-words">{rd(hero.title)}</h1>}
          <div className="flex flex-col sm:flex-row gap-4">
            <Link href={`/${lang}/collections/women`} className={`${btn} bg-white text-black border border-white hover:bg-transparent hover:text-white`}>{d.discoverCollection}</Link>
            <Link href={`/${lang}/collections/men`}   className={`${btn} bg-transparent text-white border border-white hover:bg-white hover:text-black`}>{d.mensCollection}</Link>
          </div>
        </div>
      </section>

      <Gap icon section={s('gap1')} lang={lang} rd={rd} />

      <ImageSection section={s('section2')} lang={lang} alt="Women Ready-To-Wear" rd={rd} />
      <Gap section={s('gap2')} lang={lang} rd={rd} />

      <ImageSection section={s('section3')} lang={lang} alt="Bags" rd={rd} />
      <Gap section={s('gap3')} lang={lang} rd={rd} />

      <ImageSection section={s('section4')} lang={lang} alt="Signature Handbag" rd={rd} />
      <Gap section={s('gap4')} lang={lang} rd={rd} />

      <VideoSection
        section={s('section5')} lang={lang}
        fallbackMp4="https://cdn.dior.com/couture/uploads/inspirations/videos/mp4/000/035/384/6538e96dc2e10/original/summer24-mens-film-16-9.mp4"
        rd={rd}
      />
      <Gap section={s('gap5')} lang={lang} rd={rd} />

      <ImageSection section={s('section6')} lang={lang} alt="Jewelry" rd={rd} />
      <Gap section={s('gap6')} lang={lang} rd={rd} />

      {/* 7 NEW ARRIVALS */}
      {products.length > 0 && (
        <section className="py-40 px-8 md:px-20 lg:px-32 max-w-screen-2xl mx-auto">
          <div className="flex items-end justify-between mb-20">
            <div>
              <p className="font-body text-[10px] tracking-[0.4em] uppercase text-black/40 mb-6">{d.curatedSelection}</p>
              <h2 className="font-display text-4xl sm:text-5xl md:text-7xl font-light tracking-[0.03em] leading-[1.12] sm:leading-[1.1] md:leading-[1.05] break-words">{d.newArrivals}</h2>
            </div>
            <Link href={`/${lang}/collections/women`}
              className="hidden md:block font-body text-[10px] tracking-[0.2em] uppercase underline underline-offset-4 text-black/50 hover:text-black transition-colors">
              {d.viewAll}
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-20">
            {products.map(p => (
              <Link key={p.id} href={`/${lang}/product/${p.slug}`} className="group block">
                <div className="relative overflow-hidden bg-[#f5f4f2] mb-6 product-image-swap" style={{ aspectRatio: '3/4' }}>
                  <Image src={p.images[0]?.url ?? 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80'}
                    alt={p.name} fill className="object-cover img-main" sizes="(max-width: 640px) 50vw, 25vw" />
                  {p.images[1] && <Image src={p.images[1].url} alt={p.name} fill className="object-cover img-alt" sizes="(max-width: 640px) 50vw, 25vw" />}
                </div>
                <p className="font-display text-lg font-light text-black mb-2 group-hover:opacity-60 transition-opacity">{p.name}</p>
                <p className="font-body text-sm text-black/50">{formatPrice(p.price, lang, arsRate)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 8 QUOTE */}
      {s('quote').body && (
        <section className="py-52 text-center px-8 bg-[#f5f4f2]">
          <blockquote className="font-display text-2xl sm:text-3xl md:text-5xl lg:text-6xl font-light text-black max-w-5xl mx-auto leading-[1.35] sm:leading-[1.3] md:leading-[1.25] lg:leading-[1.2] tracking-[0.02em] italic break-words">
            &ldquo;{s('quote').body}&rdquo;
          </blockquote>
          {s('quote').title && (
            <p className="font-body text-[10px] tracking-[0.3em] uppercase text-black/40 mt-14">{s('quote').title}</p>
          )}
        </section>
      )}

      <VideoSection
        section={s('sectionClose')} lang={lang}
        fallbackMp4="https://cdn.dior.com/couture/uploads/inspirations/videos/mp4/000/038/813/6791d94f93a18/original/FW26_DIOR_RTW_LAUNCH_FILM_16-9.mp4"
        rd={rd}
      />

      {/* 10 NEWSLETTER */}
    </div>
  )
}
