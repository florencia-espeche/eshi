// Mensajes para los errores del inicio de sesión con Google (llegan en la dirección: /auth/login?error=CODIGO).
// Devuelve '' si no hay error, para que la pantalla no muestre nada.
export function oauthErrorMessage(code: string | undefined | null, isEs: boolean): string {
  if (!code) return ''
  switch (code) {
    case 'OAuthAccountNotLinked':
      return isEs
        ? 'Ese correo ya tiene una cuenta. Iniciá sesión con tu correo y contraseña.'
        : 'That email already has an account. Sign in with your email and password.'
    case 'AccessDenied':
      return isEs
        ? 'Google no pudo confirmar tu correo. Probá con otra cuenta o iniciá sesión con tu correo y contraseña.'
        : 'Google could not confirm your email. Try another account or sign in with your email and password.'
    default:
      return isEs
        ? 'No se pudo iniciar sesión con Google. Intentá de nuevo.'
        : 'Could not sign in with Google. Please try again.'
  }
}
