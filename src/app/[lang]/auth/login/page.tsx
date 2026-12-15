import { getDbDictionary } from '@/lib/site-content'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getSiteName } from '@/lib/site-name'
import { LoginForm } from '@/components/auth/LoginForm'

export default async function LoginPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ error?: string }> }) {
  const { lang: _pLang } = await params
  const { error: oauthError } = await searchParams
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
          <h1 className="font-display text-4xl font-light">{dict.auth.signIn}</h1>
          <p className="font-body text-sm text-dior-gray-500 mt-3">{dict.auth.signInDesc}</p>
        </div>
        <LoginForm lang={lang} dict={dict.auth} oauthError={oauthError} />
      </div>
    </div>
  )
}
