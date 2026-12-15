import { pick4 } from '@/i18n/pick'

// Mensajes para los errores del inicio de sesión con Google (llegan en la dirección: /auth/login?error=CODIGO).
// Devuelve '' si no hay error, para que la pantalla no muestre nada.
export function oauthErrorMessage(code: string | undefined | null, lang: string): string {
  if (!code) return ''
  switch (code) {
    case 'OAuthAccountNotLinked':
      return pick4(lang,
        'Ese correo ya tiene una cuenta. Iniciá sesión con tu correo y contraseña.',
        'That email already has an account. Sign in with your email and password.',
        'Cette adresse e-mail a déjà un compte. Connectez-vous avec votre e-mail et votre mot de passe.',
        'Questa email ha già un account. Accedi con la tua email e la tua password.')
    case 'AccessDenied':
      return pick4(lang,
        'Google no pudo confirmar tu correo. Probá con otra cuenta o iniciá sesión con tu correo y contraseña.',
        'Google could not confirm your email. Try another account or sign in with your email and password.',
        'Google n\'a pas pu confirmer votre e-mail. Essayez un autre compte ou connectez-vous avec votre e-mail et votre mot de passe.',
        'Google non è riuscito a confermare la tua email. Prova con un altro account o accedi con la tua email e la tua password.')
    default:
      return pick4(lang,
        'No se pudo iniciar sesión con Google. Intentá de nuevo.',
        'Could not sign in with Google. Please try again.',
        'Impossible de se connecter avec Google. Veuillez réessayer.',
        'Impossibile accedere con Google. Riprova.')
  }
}
