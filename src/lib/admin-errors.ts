// Traduce el rechazo del servidor a un mensaje que se entienda. Un 401 o 403 casi
// siempre significa que la sesión de administrador se reemplazó: el navegador
// guarda UNA sola sesión por dirección, así que entrar como comprador en otra
// pestaña le saca los permisos a la pestaña del admin.
export function adminErrorMessage(status: number, serverMsg?: string): string {
  if (status === 401) return 'Tu sesión venció. Volvé a iniciar sesión como administrador.'
  if (status === 403) return 'Esta sesión no es de administrador (¿entraste como comprador en otra pestaña?). Volvé a iniciar sesión como administrador.'
  return serverMsg ?? `Error ${status}`
}
