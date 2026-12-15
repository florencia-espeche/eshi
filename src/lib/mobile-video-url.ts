// Los videos (hero de la Home, secciones, galería de producto) se guardan
// en Cloudinary y hasta ahora se servían tal cual se subieron — sin ninguna
// compresión ni límite de resolución pensado para mobile. En desktop con
// banda ancha no se nota tanto, pero en el celular (Wi-Fi doméstico + túnel
// gratis de Cloudflare) esa es la demora real: no importa CUÁNDO arranca a
// cargar el archivo si el archivo en sí pesa varios MB.
//
// Cloudinary permite pedir una transformación (calidad/resolución) insertando
// parámetros directo en la URL, sin re-subir ni duplicar nada en el storage —
// esto solo afecta qué versión del video devuelve el CDN.
export function mobileVideoUrl(url: string | null | undefined): string | null {
  if (!url) return null
  const marker = '/video/upload/'
  const idx = url.indexOf(marker)
  if (!url.includes('res.cloudinary.com') || idx === -1) return url // no es Cloudinary, no tocar

  const insertAt = idx + marker.length
  // q_auto:eco = calidad automática, preset más liviano (buen equilibrio
  // calidad/peso). w_780 = nunca más ancho de lo que ocupa en pantalla un
  // celular — no tiene sentido bajar un video a mayor resolución que la
  // que se va a mostrar.
  const transform = 'q_auto:eco,w_780,c_limit/'
  return url.slice(0, insertAt) + transform + url.slice(insertAt)
}
