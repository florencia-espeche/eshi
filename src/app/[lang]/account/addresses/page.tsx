import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { safeQuery } from '@/lib/db'
import { AddressManager } from '@/components/account/AddressManager'

import { isValidLocale, defaultLocale } from '@/i18n/config'

export const metadata = { title: 'My Addresses' }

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
            Back to My Account
          </Link>
          <p className="section-label mb-3">My Account</p>
          <h1 className="font-display text-4xl font-light">My Addresses</h1>
        </div>
      </div>
      <div className="max-w-3xl mx-auto px-6 md:px-10 py-12 md:py-16">
        <AddressManager addresses={addresses} lang={lang} />
      </div>
    </div>
  )
}
