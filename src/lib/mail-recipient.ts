// A quién se manda un correo dirigido a una persona (verificación de cuenta, recuperación de contraseña, confirmación del newsletter).
//
// El remitente de prueba de Resend (onboarding@resend.dev) solo puede entregar al correo de la cuenta de Resend. Mientras se use ese remitente, esos
// correos van al administrador (que reenvía el enlace a mano). Cuando FROM_DOMAIN apunta a una dirección de un dominio verificado en Resend, van
// directo a la persona.

export const SANDBOX_FROM = 'onboarding@resend.dev'

/** ¿El sitio sigue usando el remitente de prueba de Resend (sin dominio propio verificado)? */
export function usingSandboxSender(from: string | undefined | null): boolean {
  const f = (from ?? '').trim().toLowerCase()
  return f === '' || f === SANDBOX_FROM
}

/** Con el remitente de prueba, el administrador; con un dominio verificado, la persona. */
export function recipientFor(personEmail: string, adminEmail: string, from: string | undefined | null): string {
  return usingSandboxSender(from) ? adminEmail : personEmail
}
