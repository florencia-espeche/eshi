import { getAppUrl } from '@/lib/app-url'
import MercadoPagoConfig, { Preference, Payment } from 'mercadopago'
import { getSiteName } from '@/lib/site-name'

export function getMPClient() {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN
  if (!token) throw new Error('MERCADOPAGO_ACCESS_TOKEN no esta definido en .env')
  return new MercadoPagoConfig({
    accessToken: token,
    options: { timeout: 15000 },
  })
}

export interface MPItem {
  id: string
  title: string
  quantity: number
  unit_price: number
  currency_id?: string
  picture_url?: string
  description?: string
}

export async function createPreference(opts: {
  items: MPItem[]
  payer?: { email: string; name?: string }
  orderId: string
  lang?: string
  backUrls?: { success?: string; failure?: string; pending?: string }
}) {
  const APP_URL = await getAppUrl()
  const client = getMPClient()
  const api = new Preference(client)

  const items = opts.items.map(item => ({
    id:          String(item.id).slice(0, 256),
    title:       String(item.title).slice(0, 256),
    quantity:    Math.max(1, Math.round(item.quantity)),
    unit_price:  Math.max(0.01, Number(item.unit_price.toFixed(2))),
    currency_id: item.currency_id ?? 'ARS',
    ...(item.picture_url?.startsWith('https://') ? { picture_url: item.picture_url } : {}),
  }))

  const lang = opts.lang ?? 'es'
  const isHttps = APP_URL.startsWith('https://')

  const body: any = {
    items,
    payer: opts.payer?.email ? { email: opts.payer.email } : undefined,
    back_urls: {
      // MP appends its own `external_reference` to these URLs on return, so we
      // pass ours under a different name — otherwise the param arrives twice
      // and Next.js parses it as an array.
      success: `${APP_URL}/${lang}/checkout/success?order=${opts.orderId}`,
      failure: `${APP_URL}/${lang}/checkout/failure?order=${opts.orderId}`,
      pending: `${APP_URL}/${lang}/checkout/pending?order=${opts.orderId}`,
    },
    ...(isHttps ? { auto_return: 'approved' } : {}),
    external_reference: opts.orderId,
    statement_descriptor: (await getSiteName()).toUpperCase().slice(0, 22),
  }

  // notification_url and auto_return only work with public HTTPS URLs
  if (isHttps) {
    body.notification_url = `${APP_URL}/api/webhooks/mercadopago`
  }

  console.log('[MP] Creating preference:', JSON.stringify(body, null, 2))

  try {
    const result = await api.create({ body })
    console.log('[MP] OK - preference id:', result.id)
    return result
  } catch (err: any) {
    console.error('[MP] FAILED:', JSON.stringify(err, Object.getOwnPropertyNames(err), 2))
    throw err
  }
}

export async function getPayment(paymentId: string | number) {
  const client = getMPClient()
  const api = new Payment(client)
  return api.get({ id: String(paymentId) })
}
