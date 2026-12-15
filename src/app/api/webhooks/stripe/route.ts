import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { applyApprovedPayment } from '@/lib/order-payment'

// Stripe sends raw body - must disable body parsing
export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const key           = process.env.STRIPE_SECRET_KEY
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  if (!key) return NextResponse.json({ error: 'Stripe not configured' }, { status: 500 })

  const stripe = new Stripe(key, { apiVersion: '2026-05-27.dahlia' as never })
  const body   = await req.text()

  // Verify signature when webhook secret is configured (production)
  let event: Stripe.Event
  if (webhookSecret) {
    const sig = req.headers.get('stripe-signature') ?? ''
    try {
      event = stripe.webhooks.constructEvent(body, sig, webhookSecret)
    } catch (err: any) {
      console.error('[Stripe webhook] signature verification failed:', err.message)
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }
  } else {
    // Dev mode - no signature check
    event = JSON.parse(body) as Stripe.Event
  }

  if (event.type === 'checkout.session.completed') {
    const session  = event.data.object as Stripe.Checkout.Session
    const orderId  = session.metadata?.orderId
    const paymentIntent = typeof session.payment_intent === 'string'
      ? session.payment_intent : null

    if (orderId && session.payment_status === 'paid') {
      // Pedido pendiente → Pagado. Si el pedido se había cancelado por vencimiento, vuelve a reservar el
      // stock; si ya no hay, queda cancelado con el pago registrado y se le avisa al admin para reembolsar.
      const outcome = await applyApprovedPayment(orderId, { paymentId: paymentIntent ?? session.id, provider: 'stripe' })
      console.log(`[Stripe webhook] Pedido ${orderId}: ${outcome}`)
    }
  }

  return NextResponse.json({ received: true })
}
