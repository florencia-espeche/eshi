import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

// GET /api/mobile/config
// Configuración pública que la app necesita al abrir. Por ahora: si los pagos son de PRUEBA (la app muestra un cartel en el checkout).
// Se controla con la variable NEXT_PUBLIC_PAYMENTS_TEST_MODE de Vercel: es de prueba salvo que valga exactamente "false"
// (al salir con cobros reales se pone en false y se vuelve a desplegar; el cartel del sitio y el de la app desaparecen juntos).
export async function GET() {
  return NextResponse.json(
    { paymentsTestMode: process.env.NEXT_PUBLIC_PAYMENTS_TEST_MODE !== 'false' },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
