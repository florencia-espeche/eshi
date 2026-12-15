import { getDbDictionary } from '@/lib/site-content'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getSiteName } from '@/lib/site-name'
import { RegisterForm } from '@/components/auth/RegisterForm'

export default async function RegisterPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const [dict, siteName] = await Promise.all([
    getDbDictionary(lang as any),
    getSiteName(),
  ])
  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-dior-cream flex items-center justify-center px-6 py-20">
      <div className="w-full max-w-md">
        <div className="text-center mb-12">
          <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.4em] mb-4">{siteName.toUpperCase()}</p>
          <h1 className="font-display text-4xl font-light">{dict.auth.register}</h1>
          <p className="font-body text-sm text-dior-gray-500 mt-3">{dict.auth.registerDesc}</p>
        </div>
        <RegisterForm lang={lang} dict={dict.auth} />
      </div>
    </div>
  )
}
