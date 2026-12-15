import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getSiteName } from '@/lib/site-name'
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm'
import { pick4 } from '@/i18n/pick'

export default async function ResetPasswordPage({
  params, searchParams,
}: {
  params:       Promise<{ lang: string }>
  searchParams: Promise<{ token?: string; email?: string; source?: string }>
}) {
  const { lang: _pLang } = await params
  const _sp  = await searchParams
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const siteName = await getSiteName()
  const token = _sp.token ?? ''
  const email = _sp.email ?? ''
  const source = _sp.source ?? ''
  const isEs = lang === 'es'

  if (!token || !email) {
    return (
      <div className="overflow-x-hidden w-full min-h-screen bg-dior-cream flex items-center justify-center px-6 py-20">
        <div className="text-center">
          <h1 className="font-display text-3xl font-light mb-4">{pick4(lang, 'Link invalido', 'Invalid link', 'Lien invalide', 'Link non valido')}</h1>
          <p className="font-body text-sm text-dior-gray-500">
            {pick4(lang, 'El link de restablecimiento no es valido.', 'The reset link is not valid.', 'Le lien de réinitialisation n\'est pas valide.', 'Il link di reimpostazione non è valido.')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dior-cream flex items-center justify-center px-6 py-20">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <p className="label-dior text-[10px] text-dior-gray-400 tracking-[0.4em] mb-6">{siteName.toUpperCase()}</p>
          <h1 className="font-display text-3xl font-light mb-3">
            {pick4(lang, 'Nueva Contrasena', 'New Password', 'Nouveau mot de passe', 'Nuova password')}
          </h1>
          <p className="font-body text-sm text-dior-gray-500">
            {pick4(lang, `Para: ${email}`, `For: ${email}`, `Pour : ${email}`, `Per: ${email}`)}
          </p>
        </div>
        <ResetPasswordForm lang={lang} token={token} email={email} source={source} />
      </div>
    </div>
  )
}
