import Stripe from 'stripe'
import { getAppUrl } from '@/lib/app-url'

export function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error('STRIPE_SECRET_KEY is not defined in .env')
  return new Stripe(key, { apiVersion: '2026-05-27.dahlia' as never })
}

export interface StripeItem {
  name: string
  price: number  // in USD
  quantity: number
  image?: string
}

export async function createStripeSession(opts: {
  shipping?: number       // envio en USD; si es mayor que 0 se cobra como una linea mas
  shippingLabel?: string  // nombre de esa linea (Envio / Shipping)
  orderId: string
  items: StripeItem[]
  customerEmail: string
  successUrl: string
  cancelUrl: string
}) {
  const stripe  = getStripeClient()
  const APP_URL = await getAppUrl()

  // El envio se cobra como una linea mas, igual que en MercadoPago. Sin esto el
  // comprador pagaba solo los productos y el pedido registraba un total mayor.
  const shippingItems: StripeItem[] = opts.shipping && opts.shipping > 0
    ? [{ name: opts.shippingLabel ?? 'Shipping', price: opts.shipping, quantity: 1 }]
    : []

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    customer_email: opts.customerEmail,
    line_items: [...opts.items, ...shippingItems].map(item => ({
      quantity: item.quantity,
      price_data: {
        currency: 'usd',
        unit_amount: Math.round(item.price * 100), // Stripe uses cents
        product_data: {
          name: item.name,
          ...(item.image?.startsWith('https://') ? { images: [item.image] } : {}),
        },
      },
    })),
    metadata: {
      orderId: opts.orderId,
    },
    success_url: opts.successUrl,
    cancel_url:  opts.cancelUrl,
  })

  return session
}
