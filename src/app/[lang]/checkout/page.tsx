import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { getDbDictionary } from '@/lib/site-content'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { CheckoutClient } from '@/components/cart/CheckoutClient'

export default async function CheckoutPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const session = await auth()

  // Force login - redirect to login page with return URL
  if (!session?.user?.id) {
    redirect(`/${lang}/auth/login?callbackUrl=/${lang}/checkout`)
  }

  const dict = await getDbDictionary(lang as any)
  return <CheckoutClient lang={lang} dict={dict} />
}
