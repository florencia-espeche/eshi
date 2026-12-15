import type { Metadata } from 'next'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getDbDictionary } from '@/lib/site-content'
import { SessionProvider } from 'next-auth/react'
import { CartHydration } from '@/components/cart/CartHydration'
import { CartDrawer } from '@/components/cart/CartDrawer'
import { Chatbot } from '@/components/Chatbot'
import { WhatsAppWidget } from '@/components/WhatsAppWidget'
import { prisma } from '@/lib/prisma'
import { getSiteName } from '@/lib/site-name'
import { SiteNameProvider } from '@/components/SiteNameProvider'
import { MenuProvider } from '@/components/MenuContext'
import { MPReturnChecker } from '@/components/MPReturnChecker'
import { NavProgress } from '@/components/ui/NavProgress'
import { Suspense } from 'react'
import { Header } from '@/components/layout/HeaderServer'
import { AnnouncementBar } from '@/components/layout/AnnouncementBar'
import { Footer } from '@/components/layout/Footer'
import { Toaster } from '@/components/ui/Toaster'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const siteName = await getSiteName()
  return {
    title: { default: siteName, template: `%s - ${siteName}` },
    description: lang === 'es'
      ? `Descubre la moda, los bolsos, los zapatos y los accesorios de ${siteName}.`
      : `Discover ${siteName} fashion, bags, shoes and accessories.`,
  }
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ lang: string }>
}) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale

  // Layout runs on every navigation — fetch everything concurrently so the
  // shell isn't blocked by three sequential round-trips.
  const [dict, settings, siteName] = await Promise.all([
    getDbDictionary(lang),
    prisma.siteSettings.findUnique({
      where:  { id: 'singleton' },
      select: { whatsappNumber: true },
    }).catch(() => null),
    getSiteName(),
  ])
  const whatsappNumber = (settings as any)?.whatsappNumber || process.env.WHATSAPP_NUMBER || ''

  return (
    <SessionProvider>
      <SiteNameProvider siteName={siteName}>
        <MenuProvider>
          <Suspense fallback={null}><NavProgress /></Suspense>
          <CartHydration />
          <MPReturnChecker />
          <AnnouncementBar dict={dict.footer} />
          <Header lang={lang} dict={dict.nav} siteName={siteName} />
          <main className="w-full overflow-x-hidden min-w-0">{children}</main>
          <Footer lang={lang} siteName={siteName} />
          <CartDrawer dict={dict.cart} />
          <Chatbot />
          {whatsappNumber && <WhatsAppWidget phoneNumber={whatsappNumber} />}
          <Toaster />
        </MenuProvider>
      </SiteNameProvider>
    </SessionProvider>
  )
}
