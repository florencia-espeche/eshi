import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { createPreference } from '@/lib/mercadopago'
import { createStripeSession } from '@/lib/stripe'
import { usdToArs } from '@/lib/exchange-rate'
import { z } from 'zod'
import { getAppUrl } from '@/lib/app-url'
import { expireStalePendingOrders } from '@/lib/order-payment'
import { pick4 } from '@/i18n/pick'

const schema = z.object({
  lang:  z.string().default('en'),
  items: z.array(z.object({
    productId: z.string(),
    variantId: z.string().optional(),
    name:      z.string(),
    price:     z.number(),
    quantity:  z.number().int().positive(),
    image:     z.string().optional(),
    color:     z.string().optional(),
    slug:      z.string().optional(),
  })),
  address: z.object({
    firstName:  z.string(),
    lastName:   z.string(),
    line1:      z.string(),
    line2:      z.string().optional(),
    city:       z.string(),
    state:      z.string().optional(),
    postalCode: z.string(),
    country:    z.string(),
  }),
  total: z.number(),
  // Buyer's chosen gateway. Falls back to the language default when absent
  // (older clients / direct API calls).
  provider: z.enum(['mercadopago', 'stripe']).optional(),
})

// Rolls back a PENDING order: restores decremented stock and deletes the order.
// Used when MP/Stripe fail to create a payment preference AFTER we already
// reserved stock inside the transaction — without this, stock would leak.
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
          data:  { stock: { increment: item.quantity } },
        })
      }
      await tx.order.delete({ where: { id: orderId } })
    })
  } catch (e) {
    console.error('[orders] Failed to restore stock / delete order', orderId, e)
  }
}


export async function POST(req: NextRequest) {
  const APP = await getAppUrl()
  const APP_URL = APP
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Antes de mirar el stock, se liberan los pedidos de cualquiera que llevan más de 10 minutos sin pagarse:
  // si no, un pedido abandonado deja el producto reservado y este comprador vería "sin stock" sin motivo.
  // Nunca debe impedir la compra: si falla, se sigue.
  await expireStalePendingOrders().catch(e => console.error('[orders] no se pudieron vencer los pedidos abandonados:', e))

  const body   = await req.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
  }

  const { lang, items, address, total: _clientTotal, provider } = parsed.data
  const isES = lang === 'es'

  // Which gateway to use is the buyer's choice, independent of UI language.
  // Currency follows the gateway: MercadoPago settles ARS, Stripe settles USD.
  const gateway = provider ?? (isES ? 'mercadopago' : 'stripe')
  const isMP    = gateway === 'mercadopago'

  // ── Real-time stock & price validation (BEFORE creating anything) ──────
  // Re-fetch every product/variant fresh from the DB at confirmation time —
  // never trust prices or stock the client sent in the cart payload.
  const variantIds = items
    .map(i => i.variantId)
    .filter((id): id is string => !!id && !id.includes('-default'))

  const [freshVariants, freshProducts] = await Promise.all([
    variantIds.length > 0
      ? prisma.productVariant.findMany({
          where:  { id: { in: variantIds } },
          select: { id: true, productId: true, stock: true, price: true, size: true, color: true },
        })
      : Promise.resolve([]),
    prisma.product.findMany({
      where:  { id: { in: [...new Set(items.map(i => i.productId))] } },
      select: { id: true, price: true, nameEs: true, name: true },
    }),
  ])

  const variantById      = new Map(freshVariants.map(v => [v.id, v]))
  const productById      = new Map(freshProducts.map(p => [p.id, p]))
  const validVariantIds  = new Set(freshVariants.map(v => v.id))

  const stockErrors: string[] = []

  for (const item of items) {
    const product = productById.get(item.productId)
    if (!product) {
      stockErrors.push(pick4(lang, `Producto ya no disponible: ${item.name}`, `Product no longer available: ${item.name}`, `Produit n'est plus disponible : ${item.name}`, `Prodotto non più disponibile: ${item.name}`))
      continue
    }

    if (item.variantId && !item.variantId.includes('-default')) {
      const variant = variantById.get(item.variantId)
      if (!variant) {
        stockErrors.push(pick4(lang, `Variante no encontrada: ${item.name}`, `Variant not found: ${item.name}`, `Variante introuvable : ${item.name}`, `Variante non trovata: ${item.name}`))
        continue
      }
      // The variant must belong to the product the cart claims — otherwise a
      // tampered request could pair a cheap variant with an expensive product.
      if (variant.productId !== item.productId) {
        stockErrors.push(
          pick4(lang,
            `La variante seleccionada no corresponde a "${item.name}"`,
            `The selected variant does not belong to "${item.name}"`,
            `La variante sélectionnée ne correspond pas à « ${item.name} »`,
            `La variante selezionata non corrisponde a "${item.name}"`)
        )
        continue
      }
      // Describe the exact product + size + color combination in the message
      const attrs = [
        variant.size  ? pick4(lang, `talle ${variant.size}`, `size ${variant.size}`, `taille ${variant.size}`, `taglia ${variant.size}`) : null,
        variant.color ? pick4(lang, `color ${variant.color}`, `color ${variant.color}`, `couleur ${variant.color}`, `colore ${variant.color}`) : null,
      ].filter(Boolean).join(', ')
      const label = attrs ? `"${item.name}" (${attrs})` : `"${item.name}"`

      if (variant.stock < item.quantity) {
        const avail = Math.max(0, variant.stock)
        stockErrors.push(
          pick4(lang,
            `Sin stock suficiente de ${label} — disponible: ${avail}, solicitado: ${item.quantity}`,
            `Not enough stock for ${label} — available: ${avail}, requested: ${item.quantity}`,
            `Stock insuffisant pour ${label} — disponible : ${avail}, demandé : ${item.quantity}`,
            `Scorte insufficienti per ${label} — disponibili: ${avail}, richiesti: ${item.quantity}`)
        )
      }
    }
  }

  if (stockErrors.length > 0) {
    return NextResponse.json({
      error: pick4(lang, 'Stock insuficiente:\n', 'Insufficient stock:\n', 'Stock insuffisant :\n', 'Scorte insufficienti:\n') + stockErrors.join('\n'),
      code: 'OUT_OF_STOCK',
    }, { status: 409 })
  }

  // Authoritative current prices — never trust client-sent prices from the cart
  const getItemPrice = (item: typeof items[number]): number => {
    const variant = item.variantId ? variantById.get(item.variantId) : null
    const product  = productById.get(item.productId)
    return variant?.price ?? product?.price ?? item.price
  }

  const subtotal = items.reduce((acc, i) => acc + getItemPrice(i) * i.quantity, 0)
  const shipping = subtotal > 200 ? 0 : 15
  const authoritativeTotal = subtotal + shipping

  let savedAddress: any
  try {
    savedAddress = await prisma.address.create({
      data: {
        userId:     session.user.id,
        firstName:  address.firstName,
        lastName:   address.lastName,
        line1:      address.line1,
        line2:      address.line2 ?? null,
        city:       address.city,
        state:      address.state ?? '',
        postalCode: address.postalCode,
        country:    address.country,
        source:     'checkout',
      },
    })
  } catch (e: any) {
    if (e?.code === 'P2022') {
      savedAddress = await prisma.address.create({
        data: {
          userId:     session.user.id,
          firstName:  address.firstName,
          lastName:   address.lastName,
          line1:      address.line1,
          line2:      address.line2 ?? null,
          city:       address.city,
          state:      address.state ?? '',
          postalCode: address.postalCode,
          country:    address.country,
        },
      })
    } else throw e
  }

  const arsRate      = isMP ? await usdToArs(1).catch(() => 1000) : 1
  const currency     = isMP ? 'ARS' : 'USD'
  const displayTotal = isMP ? Math.round(authoritativeTotal * arsRate) : authoritativeTotal

  // ── Create order + decrement stock atomically ───────────────────────────
  // Everything below happens in a single DB transaction: if any variant runs
  // out of stock between our earlier check and now (a race with another
  // buyer), the whole transaction rolls back and nothing is charged/created.
  const orderItemsData = items.map(item => ({
    productId: item.productId,
    variantId: (item.variantId && validVariantIds.has(item.variantId)) ? item.variantId : null,
    quantity:  item.quantity,
    price:     getItemPrice(item),
    color:     item.color ?? null,
    image:     item.image?.startsWith('https://') ? item.image : null,
  }))

  let order: any
  try {
    order = await prisma.$transaction(async (tx) => {
      // Decrement stock for each item that has a real variant, guarded so it
      // can never go negative (atomic conditional update).
      for (const item of orderItemsData) {
        if (!item.variantId) continue
        const result = await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data:  { stock: { decrement: item.quantity } },
        })
        if (result.count === 0) {
          throw Object.assign(new Error('OUT_OF_STOCK_RACE'), { code: 'OUT_OF_STOCK_RACE' })
        }
      }

      try {
        return await tx.order.create({
          data: {
            userId:       session.user.id,
            addressId:    savedAddress.id,
            subtotal,
            shipping,
            total:        authoritativeTotal,
            currency,
            displayTotal,
            status:       'PENDING',
            items: { create: orderItemsData },
          },
        })
      } catch (e: any) {
        if (e?.code === 'P2022') {
          // One or more of currency/displayTotal/emailSentAt columns don't exist
          // yet (run `npx prisma db push`). Retry with an explicit select that
          // only asks for columns guaranteed to exist in the original schema —
          // Prisma's default (no select) tries to RETURN every schema field,
          // which fails even if we don't write to the missing column.
          return await tx.order.create({
            data: {
              userId:    session.user.id,
              addressId: savedAddress.id,
              subtotal,
              shipping,
              total:     authoritativeTotal,
              status:    'PENDING',
              items: { create: orderItemsData },
            },
            select: {
              id: true, userId: true, addressId: true, status: true,
              subtotal: true, shipping: true, total: true,
              mpPaymentId: true, mpStatus: true,
              createdAt: true, updatedAt: true,
            },
          })
        }
        throw e
      }
    })
  } catch (e: any) {
    if (e?.code === 'OUT_OF_STOCK_RACE') {
      return NextResponse.json({
        error: pick4(lang,
          'Uno de los productos se agotó mientras confirmabas la compra. Por favor revisá tu carrito.',
          'One of the items sold out while you were checking out. Please review your cart.',
          'Un des articles est épuisé pendant votre commande. Veuillez vérifier votre panier.',
          'Uno degli articoli è terminato durante l\'acquisto. Controlla il tuo carrello.'),
        code: 'OUT_OF_STOCK',
      }, { status: 409 })
    }
    throw e
  }


  // ── MercadoPago → ARS ─────────────────────────────────────────────────────
  if (isMP) {
    try {
      const productItems = await Promise.all(items.map(async item => ({
        id:          item.productId,
        title:       item.name,
        quantity:    item.quantity,
        unit_price:  Math.round(await usdToArs(getItemPrice(item))),
        currency_id: 'ARS',
        ...(item.image?.startsWith('https://') ? { picture_url: item.image } : {}),
      })))

      // Always include shipping as separate item (even if 0, show it)
      const shippingItem = shipping > 0 ? [{
        id:          'shipping',
        title:       'Envío',
        quantity:    1,
        unit_price:  Math.round(await usdToArs(shipping)),
        currency_id: 'ARS',
      }] : []

      const arsItems = [...productItems, ...shippingItem]

      const preference = await createPreference({
        orderId: order.id,
        items:   arsItems,
        payer:   { email: session.user.email ?? '', name: session.user.name ?? '' },
        lang,
      })

      const redirectUrl = (preference as any).init_point ?? (preference as any).sandbox_init_point ?? null
      if (!redirectUrl) throw new Error('No init_point in MP response')

      await prisma.order.update({
        where:  { id: order.id },
        data:   { mpPaymentId: preference.id ? String(preference.id) : null },
        select: { id: true }, // avoid RETURNING columns that may not be migrated yet
      })

      return NextResponse.json({ orderId: order.id, provider: 'mercadopago', redirectUrl })

    } catch (err: any) {
      const msg = err?.cause?.message ?? err?.message ?? 'MercadoPago error'
      // Restore stock and remove the order — MP preference creation failed, no charge occurred
      await restoreStockAndDeleteOrder(order.id, orderItemsData)
      return NextResponse.json({ error: `MercadoPago: ${msg}` }, { status: 502 })
    }
  }

  // ── Stripe → USD ──────────────────────────────────────────────────────────
  try {
    const stripeSession = await createStripeSession({
      shipping,
      shippingLabel: pick4(lang, 'Envío', 'Shipping', 'Livraison', 'Spedizione'),
      orderId:       order.id,
      customerEmail: session.user.email ?? '',
      items: items.map(item => ({
        name:     item.name,
        price:    getItemPrice(item),
        quantity: item.quantity,
        image:    item.image,
      })),
      successUrl: `${APP_URL}/${lang}/checkout/success?session_id={CHECKOUT_SESSION_ID}&external_reference=${order.id}`,
      cancelUrl:  `${APP_URL}/${lang}/checkout/failure?external_reference=${order.id}`,
    })

    await prisma.order.update({
      where:  { id: order.id },
      data:   { mpPaymentId: stripeSession.id },
      select: { id: true }, // avoid RETURNING columns that may not be migrated yet
    })

    return NextResponse.json({ orderId: order.id, provider: 'stripe', redirectUrl: stripeSession.url })

  } catch (err: any) {
    const msg = err?.message ?? 'Stripe error'
    await restoreStockAndDeleteOrder(order.id, orderItemsData)
    return NextResponse.json({ error: `Stripe: ${msg}` }, { status: 502 })
  }
}

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const orders = await prisma.order.findMany({
    where:   { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      items:   { include: { product: { include: { images: { take: 1 } } } } },
      address: true,
    },
  })

  return NextResponse.json(orders)
}
