import { NextResponse } from 'next/server'
import { getMPClient } from '@/lib/mercadopago'
import { Preference } from 'mercadopago'

/**
 * GET /api/debug/mercadopago
 * Verificar credenciales. Eliminar antes de produccion.
 */
export async function GET() {
  const token  = process.env.MERCADOPAGO_ACCESS_TOKEN
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')

  if (!token) {
    return NextResponse.json({
      ok: false, step: 'env',
      error: 'MERCADOPAGO_ACCESS_TOKEN no definido en .env',
      fix: 'Agrega MERCADOPAGO_ACCESS_TOKEN="APP_USR-..." al .env y reinicia npm run dev',
    }, { status: 500 })
  }

  // MP Argentina usa APP_USR- para AMBOS ambientes (prueba y produccion)
  const mode = token.startsWith('TEST-') ? 'LEGACY_TEST'
    : token.startsWith('APP_USR-') ? 'APP_USR (Argentina)'
    : 'UNKNOWN'

  try {
    const client = getMPClient()
    const api    = new Preference(client)

    const isHttps = appUrl.startsWith('https://')

    const result = await api.create({
      body: {
        items: [{
          id:          'debug-001',
          title:       'Test de conexion',
          quantity:    1,
          unit_price:  100,
          currency_id: 'ARS',
        }],
        back_urls: {
          success: `${appUrl}/checkout/success`,
          failure: `${appUrl}/checkout/failure`,
          pending: `${appUrl}/checkout/pending`,
        },
        // auto_return only works with public HTTPS back_urls
        ...(isHttps ? { auto_return: 'approved' } : {}),
      },
    })

    return NextResponse.json({
      ok:           true,
      mode,
      preference_id: result.id,
      init_point:   result.init_point,
      sandbox_init_point: (result as any).sandbox_init_point,
      app_url:      appUrl,
      token_preview: token.slice(0, 20) + '...',
      message: 'Credenciales validas. MercadoPago conectado.',
      nota: mode === 'APP_USR (Argentina)'
        ? 'Con credenciales APP_USR de prueba, la pantalla de pago de MP es real pero el dinero no se debita. Usar tarjetas de test.'
        : '',
    })
  } catch (err: any) {
    const cause   = err?.cause ?? null
    const message = cause?.message ?? err?.message ?? 'Error desconocido'
    const status  = err?.status ?? cause?.status ?? 502
    const detail  = cause?.cause ?? cause ?? null

    return NextResponse.json({
      ok: false,
      step: 'preference_create',
      error: message,
      http_status: status,
      detail,
      token_preview: token.slice(0, 20) + '...',
      mode,
      app_url: appUrl,
      diagnostico: {
        '401 Unauthorized':    'Access Token invalido o revocado. Copiarlo de nuevo desde el panel MP.',
        '400 Bad Request':     'Algun campo del body es invalido. Ver "detail" arriba.',
        '403 Forbidden':       'La cuenta no tiene permisos para esta operacion.',
        'ECONNREFUSED/timeout':'Problema de red. Verificar conexion a internet del servidor.',
      },
    }, { status: 502 })
  }
}
