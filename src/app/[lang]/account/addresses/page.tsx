import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { safeQuery } from '@/lib/db'
import { AddressManager } from '@/components/account/AddressManager'

import { isValidLocale, defaultLocale } from '@/i18n/config'
import { pick4 } from '@/i18n/pick'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  return { title: pick4(lang, 'Mis direcciones', 'My Addresses', 'Mes adresses', 'I miei indirizzi') }
}

export default async function AddressesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const session = await auth()
  if (!session?.user?.id) redirect(`/${lang}/auth/login`)

  const addresses = await safeQuery(() =>
    prisma.address.findMany({
      where: { userId: session.user.id, source: 'manual' },
      orderBy: [{ isDefault: 'desc' }, { id: 'asc' }],
    }), []
  )

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-dior-cream">
      <div className="bg-white border-b border-dior-gray-200">
        <div className="max-w-8xl mx-auto px-6 md:px-10 lg:px-16 py-10 md:py-14">
          <Link href="/account" className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black transition-colors mb-6 block">
            {pick4(lang, 'Volver a Mi Cuenta', 'Back to My Account', 'Retour à mon compte', 'Torna al mio account')}
          </Link>
          <p className="section-label mb-3">{pick4(lang, 'Mi Cuenta', 'My Account', 'Mon compte', 'Il mio account')}</p>
          <h1 className="font-display text-4xl font-light">{pick4(lang, 'Mis direcciones', 'My Addresses', 'Mes adresses', 'I miei indirizzi')}</h1>
        </div>
      </div>
      <div className="max-w-3xl mx-auto px-6 md:px-10 py-12 md:py-16">
        <AddressManager addresses={addresses} lang={lang} />
      </div>
    </div>
  )
}
