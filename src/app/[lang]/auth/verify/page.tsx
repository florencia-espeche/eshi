import Link from 'next/link'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getSiteName } from '@/lib/site-name'

export default async function VerifyEmailPage({
params, searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ status?: string; source?: string }>
}) {
  const { lang: rawLang } = await params
  const _sp = await searchParams
  const lang = isValidLocale(rawLang) ? rawLang : defaultLocale
  const siteName = await getSiteName()
  const l    = (p: string) => `/${lang}${p}`
  const es   = lang === 'es'
  const status = _sp.status ?? 'invalid'
  const fromMobile = _sp.source === 'mobile'

  const content = {
    ok: {
      icon:    '✓',
      color:   'text-green-700',
      bg:      'bg-green-50',
      title:   es ? 'Email verificado' : 'Email verified',
      message: fromMobile
        ? (es
            ? 'Tu direccion de email ha sido verificada correctamente. Ya podes volver a la app e iniciar sesion.'
            : 'Your email address has been successfully verified. You can go back to the app and sign in.')
        : (es
            ? 'Tu direccion de email ha sido verificada correctamente. Ya podes iniciar sesion.'
            : 'Your email address has been successfully verified. You can now sign in.'),
      cta:  es ? 'Iniciar Sesion' : 'Sign In',
      href: l('/auth/login'),
      // Si vino de la app, no mostramos ningún botón/link de retorno — el
      // usuario ya tiene la app abierta en el teléfono, simplemente vuelve
      // solo. Un deep link no aporta nada (y ni siquiera funciona en Expo
      // Go), y forzar un botón que vuelve al sitio no tiene sentido.
      hideCta: fromMobile,
    },
    expired: {
      icon:    '⏱',
      color:   'text-amber-700',
      bg:      'bg-amber-50',
      title:   es ? 'Link expirado' : 'Link expired',
      message: es
        ? 'El link de verificacion ha expirado (valido por 24 horas). Registrate de nuevo para recibir un nuevo link.'
        : 'The verification link has expired (valid for 24 hours). Please register again to receive a new link.',
      cta:     es ? 'Registrarse' : 'Register',
      href:    l('/auth/register'),
      hideCta: false,
    },
    invalid: {
      icon:    '✕',
      color:   'text-red-600',
      bg:      'bg-red-50',
      title:   es ? 'Link invalido' : 'Invalid link',
      message: es
        ? 'El link de verificacion no es valido o ya fue utilizado.'
        : 'The verification link is invalid or has already been used.',
      cta:     es ? 'Volver al inicio' : 'Return Home',
      href:    l('/'),
      hideCta: false,
    },
  }

  const c = content[status as keyof typeof content] ?? content.invalid

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-dior-cream flex items-center justify-center px-6 py-20">
      <div className="max-w-md w-full text-center">

        {/* Icon */}
        <div className={`w-20 h-20 rounded-full ${c.bg} flex items-center justify-center mx-auto mb-8`}>
          <span className={`text-3xl ${c.color}`}>{c.icon}</span>
        </div>

        {/* Logo */}
        <p className="label-dior text-[10px] text-dior-gray-400 tracking-[0.4em] mb-8">{siteName.toUpperCase()}</p>

        <h1 className="font-display text-3xl font-light mb-4">{c.title}</h1>
        <p className="font-body text-sm text-dior-gray-500 leading-relaxed mb-10">{c.message}</p>

        {!c.hideCta && (
          <Link href={c.href} className="btn-dior px-10 py-4 text-[11px] inline-block">
            {c.cta}
          </Link>
        )}
      </div>
    </div>
  )
}
