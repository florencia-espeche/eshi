import Link from 'next/link'
import { pick4 } from '@/i18n/pick'
import { isValidLocale, defaultLocale } from '@/i18n/config'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  return { title: pick4(lang, 'Error de autenticación', 'Authentication Error', 'Erreur d\'authentification', 'Errore di autenticazione') }
}

export default async function AuthErrorPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const _sp = await searchParams
  const messages: Record<string, string> = {
    Configuration: pick4(lang, 'Hay un problema con la configuración del servidor.', 'There is a problem with the server configuration.', 'Il y a un problème avec la configuration du serveur.', 'C\'è un problema con la configurazione del server.'),
    AccessDenied: pick4(lang, 'No tenés permiso para iniciar sesión.', 'You do not have permission to sign in.', 'Vous n\'avez pas l\'autorisation de vous connecter.', 'Non hai il permesso di accedere.'),
    Verification: pick4(lang, 'El link de verificación puede haber expirado o ya fue utilizado.', 'The verification link may have expired or already been used.', 'Le lien de vérification a peut-être expiré ou a déjà été utilisé.', 'Il link di verifica potrebbe essere scaduto o già utilizzato.'),
    Default: pick4(lang, 'Ocurrió un error durante la autenticación. Intentá de nuevo.', 'An error occurred during authentication. Please try again.', 'Une erreur s\'est produite lors de l\'authentification. Veuillez réessayer.', 'Si è verificato un errore durante l\'autenticazione. Riprova.'),
  }

  const message = messages[_sp.error ?? 'Default'] ?? messages.Default

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-dior-cream flex items-center justify-center px-6 py-20">
      <div className="max-w-md w-full text-center">
        <p className="font-display text-6xl font-light text-dior-gray-200 mb-6 select-none">!</p>
        <p className="section-label mb-4">{pick4(lang, 'Error de autenticación', 'Authentication Error', 'Erreur d\'authentification', 'Errore di autenticazione')}</p>
        <h1 className="font-display text-3xl font-light mb-5">{pick4(lang, 'No se pudo iniciar sesión', 'Sign In Failed', 'Échec de la connexion', 'Accesso non riuscito')}</h1>
        <p className="font-body text-sm text-dior-gray-500 leading-relaxed mb-10 max-w-sm mx-auto">
          {message}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href={`/${lang}/auth/login`} className="btn-dior px-10 py-4 text-[11px]">{pick4(lang, 'Intentar de nuevo', 'Try Again', 'Réessayer', 'Riprova')}</Link>
          <Link href={`/${lang}`} className="btn-dior-outline px-10 py-4 text-[11px]">{pick4(lang, 'Volver al inicio', 'Return Home', 'Retour à l\'accueil', 'Torna alla home')}</Link>
        </div>
      </div>
    </div>
  )
}
