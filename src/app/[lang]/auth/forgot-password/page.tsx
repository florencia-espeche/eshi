import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getSiteName } from '@/lib/site-name'
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm'

export default async function ForgotPasswordPage({
  params,
}: {
  params: Promise<{ lang: string }>
}) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const siteName = await getSiteName()

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-dior-cream flex items-center justify-center px-6 py-20">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <p className="label-dior text-[10px] text-dior-gray-400 tracking-[0.4em] mb-6">{siteName.toUpperCase()}</p>
          <h1 className="font-display text-3xl font-light mb-3">
            {lang === 'es' ? 'Olvide mi contrasena' : 'Forgot Password'}
          </h1>
          <p className="font-body text-sm text-dior-gray-500 leading-relaxed">
            {lang === 'es'
              ? 'Ingresa tu email y te enviaremos un link para restablecer tu contrasena.'
              : 'Enter your email and we will send you a link to reset your password.'}
          </p>
        </div>
        <ForgotPasswordForm lang={lang} />
      </div>
    </div>
  )
}
