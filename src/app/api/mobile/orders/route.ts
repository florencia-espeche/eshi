import { parseLocale } from '@/i18n/config'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createPreference } from '@/lib/mercadopago'
import { createStripeSession } from '@/lib/stripe'
import { usdToArs } from '@/lib/exchange-rate'
import { getAppUrl } from '@/lib/app-url'
import { getMobileUser } from '@/lib/mobile-auth'
import { cancelPendingOrder, expireStalePendingOrders } from '@/lib/order-payment'
import { z } from 'zod'

// Espejo de POST /api/orders del sitio (misma validación de stock/precios,
// misma creación atómica de la orden, mismos gateways) pero autenticado con
// el Bearer token propio de la app mobile en vez de la sesión de NextAuth.
// No se modifica /api/orders — este es un archivo nuevo.

const schema = z.object({
  lang: z.string().default('en'),
  items: z.array(z.object({
    productId: z.string(),
    variantId: z.string().optional(),
    name: z.string(),
    price: z.number(),
    quantity: z.number().int().positive(),
    image: z.string().optional(),
    slug: z.string().optional(),
  })),
  // Referencia a una dirección YA GUARDADA en "Mis Direcciones" — el checkout
  // ya no crea una fila de Address nueva en cada compra (antes se armaba una
  // por cada orden, aunque fuera exactamente la misma dirección repetida).
  addressId: z.string(),
  total: z.number(),
  provider: z.enum(['mercadopago', 'stripe']).optional(),
})

async function restoreStockAndDeleteOrder(
  orderId: string,
  orderItemsData: { variantId: string | null; quantity: number }[],
) {
  try {
    await prisma.$transaction(async (tx) => {
      for (const item of orderItemsData) {
        if (!item.variantId) continue
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        })
      }
      await tx.order.delete({ where: { id: orderId } })
    })
  } catch (e) {
    console.error('[mobile/orders] Failed to restore stock / delete order', orderId, e)
  }
}

// Red de seguridad contra stock "perdido": si un comprador abandona el pago sin pasar por el botón de
// cerrar/cancelar de la app, su orden queda PENDING con el stock ya descontado, bloqueando esa unidad para
// CUALQUIER otro comprador. Por eso la limpieza es GLOBAL (todas las órdenes PENDING vencidas, de cualquier
// usuario) y corre en cada intento de compra, de cualquiera. La lógica (expireStalePendingOrders) vive en
// @/lib/order-payment y también la llama el reloj /api/cron/expire-pending-orders cada 5 minutos, así el stock
// se libera aunque nadie esté comprando.

// A diferencia de expireStalePendingOrders (que espera 10 minutos porque no
// sabemos si el comprador sigue activo en otro lado), acá SÍ sabemos que está
// activo: está iniciando una compra nueva ahora mismo. Cualquier orden PENDING
// propia anterior quedó claramente abandonada (si no, no estaría creando otra),
// así que la liberamos al instante — si no, un comprador que falló una vez
// queda bloqueado por su propia reserva hasta que pasen los 10 minutos,
// aunque no haya ninguna compra real en curso.
async function releaseOwnPendingOrders(userId: string) {
  const own = await prisma.order.findMany({
    where: { userId, status: 'PENDING' },
    select: { id: true },
  })
  for (const order of own) {
    try {
      await cancelPendingOrder(order.id)
    } catch (e) {
      console.error('[mobile/orders] Failed to release own pending order', order.id, e)
    }
  }
}

export async function POST(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({ where: { id: auth.userId } })
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  await expireStalePendingOrders()
  await releaseOwnPendingOrders(user.id)

  const APP_URL = await getAppUrl()

  const body = await req.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_input', details: parsed.error.flatten() }, { status: 400 })
  }

  const { lang, items, addressId, provider } = parsed.data
  const isES = lang === 'es'
  const L = parseLocale(lang, 'en')
  const m = (es: string, en: string, fr: string, it: string) => ({ es, en, fr, it })[L]
  const gateway = provider ?? (isES ? 'mercadopago' : 'stripe')
  const isMP = gateway === 'mercadopago'

  // La dirección tiene que ser una ya guardada por este usuario en "Mis
  // Direcciones" — ya no se crea una fila de Address nueva en cada compra.
  const savedAddress = await prisma.address.findFirst({
    where: { id: addressId, userId: user.id },
  })
  if (!savedAddress) {
    return NextResponse.json({ error: 'address_not_found' }, { status: 400 })
  }

  const variantIds = items
    .map(i => i.variantId)
    .filter((id): id is string => !!id && !id.includes('-default'))

  const [freshVariants, freshProducts] = await Promise.all([
    variantIds.length > 0
      ? prisma.productVariant.findMany({
          where: { id: { in: variantIds } },
          select: { id: true, productId: true, stock: true, price: true, size: true, color: true },
        })
      : Promise.resolve([]),
    prisma.product.findMany({
      where: { id: { in: [...new Set(items.map(i => i.productId))] } },
      select: { id: true, price: true, nameEs: true, name: true },
    }),
  ])

  const variantById = new Map(freshVariants.map(v => [v.id, v]))
  const productById = new Map(freshProducts.map(p => [p.id, p]))
  const validVariantIds = new Set(freshVariants.map(v => v.id))

  const stockErrors: string[] = []
  for (const item of items) {
    const product = productById.get(item.productId)
    if (!product) {
      stockErrors.push(m(`Producto ya no disponible: ${item.name}`, `Product no longer available: ${item.name}`, `Produit plus disponible : ${item.name}`, `Prodotto non più disponibile: ${item.name}`))
      continue
    }
    if (item.variantId && !item.variantId.includes('-default')) {
      const variant = variantById.get(item.variantId)
      if (!variant) {
        stockErrors.push(m(`Variante no encontrada: ${item.name}`, `Variant not found: ${item.name}`, `Variante introuvable : ${item.name}`, `Variante non trovata: ${item.name}`))
        continue
      }
      if (variant.productId !== item.productId) {
        stockErrors.push(m(`La variante no corresponde a "${item.name}"`, `The variant does not belong to "${item.name}"`, `La variante ne correspond pas à « ${item.name} »`, `La variante non corrisponde a "${item.name}"`))
        continue
      }
      if (variant.stock < item.quantity) {
        const avail = Math.max(0, variant.stock)
        stockErrors.push(
          m(
            `Sin stock suficiente de "${item.name}" — disponible: ${avail}, solicitado: ${item.quantity}`,
            `Not enough stock for "${item.name}" — available: ${avail}, requested: ${item.quantity}`,
            `Stock insuffisant pour « ${item.name} » — disponible : ${avail}, demandé : ${item.quantity}`,
            `Scorte insufficienti per "${item.name}" — disponibile: ${avail}, richiesto: ${item.quantity}`,
          )
        )
      }
    }
  }

  if (stockErrors.length > 0) {
    return NextResponse.json({
      error: m('Stock insuficiente:\n', 'Insufficient stock:\n', 'Stock insuffisant :\n', 'Scorte insufficienti:\n') + stockErrors.join('\n'),
      code: 'OUT_OF_STOCK',
    }, { status: 409 })
  }

  const getItemPrice = (item: typeof items[number]): number => {
    const variant = item.variantId ? variantById.get(item.variantId) : null
    const product = productById.get(item.productId)
    return variant?.price ?? product?.price ?? item.price
  }

  const subtotal = items.reduce((acc, i) => acc + getItemPrice(i) * i.quantity, 0)
  const shipping = subtotal > 200 ? 0 : 15
  const authoritativeTotal = subtotal + shipping

  const arsRate = isMP ? await usdToArs(1).catch(() => 1000) : 1
  const currency = isMP ? 'ARS' : 'USD'
  const displayTotal = isMP ? Math.round(authoritativeTotal * arsRate) : authoritativeTotal

  const orderItemsData = items.map(item => ({
    productId: item.productId,
    variantId: (item.variantId && validVariantIds.has(item.variantId)) ? item.variantId : null,
    quantity: item.quantity,
    price: getItemPrice(item),
  }))

  let order: any
  try {
    order = await prisma.$transaction(async (tx) => {
      for (const item of orderItemsData) {
        if (!item.variantId) continue
        const result = await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        })
        if (result.count === 0) {
          throw Object.assign(new Error('OUT_OF_STOCK_RACE'), { code: 'OUT_OF_STOCK_RACE' })
        }
      }
      try {
        return await tx.order.create({
          data: {
            userId: user.id,
            addressId: savedAddress.id,
            subtotal, shipping, total: authoritativeTotal,
            currency, displayTotal, status: 'PENDING',
            items: { create: orderItemsData },
          },
        })
      } catch (e: any) {
        if (e?.code === 'P2022') {
          return await tx.order.create({
            data: {
              userId: user.id, addressId: savedAddress.id,
              subtotal, shipping, total: authoritativeTotal, status: 'PENDING',
              items: { create: orderItemsData },
            },
            select: {
              id: true, userId: true, addressId: true, status: true,
              subtotal: true, shipping: true, total: true,
              mpPaymentId: true, mpStatus: true, createdAt: true, updatedAt: true,
            },
          })
        }
        throw e
      }
    })
  } catch (e: any) {
    if (e?.code === 'OUT_OF_STOCK_RACE') {
      return NextResponse.json({
        error: m(
          'Uno de los productos se agotó mientras confirmabas la compra. Revisá tu bolsa.',
          'One of the items sold out while checking out. Please review your bag.',
          "L'un des articles est épuisé pendant votre commande. Vérifiez votre panier.",
          "Uno degli articoli è andato esaurito durante l'acquisto. Controlla il tuo carrello.",
        ),
        code: 'OUT_OF_STOCK',
      }, { status: 409 })
    }
    throw e
  }

  if (isMP) {
    try {
      const productItems = await Promise.all(items.map(async item => ({
        id: item.productId,
        title: item.name,
        quantity: item.quantity,
        unit_price: Math.round(await usdToArs(getItemPrice(item))),
        currency_id: 'ARS',
        ...(item.image?.startsWith('https://') ? { picture_url: item.image } : {}),
      })))
      const shippingItem = shipping > 0 ? [{
        id: 'shipping', title: 'Envío', quantity: 1,
        unit_price: Math.round(await usdToArs(shipping)), currency_id: 'ARS',
      }] : []
      const arsItems = [...productItems, ...shippingItem]

      const preference = await createPreference({
        orderId: order.id,
        items: arsItems,
        payer: { email: user.email, name: user.name ?? '' },
        lang,
      })

      const redirectUrl = (preference as any).init_point ?? (preference as any).sandbox_init_point ?? null
      if (!redirectUrl) throw new Error('No init_point in MP response')

      await prisma.order.update({
        where: { id: order.id },
        data: { mpPaymentId: preference.id ? String(preference.id) : null },
        select: { id: true },
      })

      return NextResponse.json({ orderId: order.id, provider: 'mercadopago', redirectUrl })
    } catch (err: any) {
      const msg = err?.cause?.message ?? err?.message ?? 'MercadoPago error'
      await restoreStockAndDeleteOrder(order.id, orderItemsData)
      return NextResponse.json({ error: `MercadoPago: ${msg}` }, { status: 502 })
    }
  }

  try {
    const stripeSession = await createStripeSession({
      shipping,
      shippingLabel: m('Envío', 'Shipping', 'Livraison', 'Spedizione'),
      orderId: order.id,
      customerEmail: user.email,
      items: items.map(item => ({
        name: item.name, price: getItemPrice(item), quantity: item.quantity, image: item.image,
      })),
      successUrl: `${APP_URL}/${lang}/checkout/success?session_id={CHECKOUT_SESSION_ID}&external_reference=${order.id}`,
      cancelUrl: `${APP_URL}/${lang}/checkout/failure?external_reference=${order.id}`,
    })

    await prisma.order.update({
      where: { id: order.id },
      data: { mpPaymentId: stripeSession.id },
      select: { id: true },
    })

    return NextResponse.json({ orderId: order.id, provider: 'stripe', redirectUrl: stripeSession.url })
  } catch (err: any) {
    const msg = err?.message ?? 'Stripe error'
    await restoreStockAndDeleteOrder(order.id, orderItemsData)
    return NextResponse.json({ error: `Stripe: ${msg}` }, { status: 502 })
  }
}

// GET /api/mobile/orders — historial de compras del usuario autenticado
// (espejo de GET /api/orders, con Bearer token en vez de sesión NextAuth).
export async function GET(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const orders = await prisma.order.findMany({
    where: { userId: auth.userId },
    orderBy: { createdAt: 'desc' },
    include: {
      items: { include: { product: { include: { images: { take: 1 } } } } },
    },
  })

  return NextResponse.json(orders.map(o => ({
    id: o.id,
    status: o.status,
    total: o.total,
    displayTotal: (o as any).displayTotal ?? o.total,
    currency: (o as any).currency ?? 'USD',
    createdAt: o.createdAt,
    items: o.items.map((it: any) => ({
      id: it.id,
      name: it.product?.name ?? '',
      image: it.product?.images?.[0]?.url ?? null,
      quantity: it.quantity,
      price: it.price,
    })),
  })))
}
