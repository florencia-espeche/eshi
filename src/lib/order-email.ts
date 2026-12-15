import { getSiteName } from '@/lib/site-name'
import { getAppUrl } from '@/lib/app-url'
import { Resend } from 'resend'
import { pick4 } from '@/i18n/pick'

const FROM     = process.env.FROM_DOMAIN ?? 'onboarding@resend.dev'
const ADMIN_TO = process.env.ADMIN_EMAIL ?? 'orespeche@hotmail.com'
const IS_FREE_PLAN = FROM === 'onboarding@resend.dev'
// Free plan: Resend only allows sending TO the account owner's email.
// Once a domain is verified (FROM_DOMAIN changed), buyer emails go out for real.

export interface OrderEmailData {
  orderId:     string
  buyerEmail:  string
  buyerName?:  string
  items: {
    name:      string
    quantity:  number
    price:     number   // always in USD (the storage currency)
  }[]
  subtotal:    number   // always in USD
  shipping:    number   // always in USD
  total:       number   // always in USD
  lang:        string
  currency:    'USD' | 'ARS'
  /** USD→ARS rate locked at purchase time. Required when currency === 'ARS'. */
  arsRate?:    number
}

function formatMoney(amount: number, currency: 'USD' | 'ARS') {
  // Explicit currency code — Intl's style:'currency' renders a bare "$" for
  // both ARS and USD in most locales, which is ambiguous in a bilingual store.
  if (currency === 'ARS') {
    return 'ARS ' + new Intl.NumberFormat('es-AR', {
      minimumFractionDigits: 0, maximumFractionDigits: 0,
    }).format(Math.round(amount))
  }
  return 'USD ' + new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Responsive scaffolding shared by both emails.
 *
 * Email clients ignore external CSS and some strip <style>, so the layout has
 * to hold up on inline styles alone — the media query below is a progressive
 * enhancement for clients that do support it (Apple Mail, iOS Mail, Gmail app).
 * The inline styles already work at any width; the query just tightens padding
 * and type on narrow screens.
 */
const RESPONSIVE_HEAD = `
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <meta name="x-apple-disable-message-reformatting"/>
  <style>
    body { -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
    table { border-collapse:collapse !important; mso-table-lspace:0; mso-table-rspace:0; }
    a { color:inherit; }

    @media only screen and (max-width:600px) {
      .shell     { width:100% !important; margin:0 !important; }
      .pad       { padding:24px 18px !important; }
      .brand     { font-size:20px !important; letter-spacing:5px !important; }
      .h2        { font-size:17px !important; }
      .cell      { font-size:12px !important; padding:8px 0 !important; }
      .cell-head { font-size:9px !important; letter-spacing:1px !important; }
      .col-name  { word-break:break-word; }
      .col-qty   { width:34px !important; }
      .col-price { width:86px !important; }
      .cta       { display:block !important; box-sizing:border-box; text-align:center; }
      .stack     { display:block !important; width:100% !important; }
    }
  </style>
`

function itemsTableHtml(items: OrderEmailData['items'], fmt: (n: number) => string, lang: string) {
  const rows = items.map(item => `
    <tr>
      <td class="cell col-name" style="padding:10px 0; border-bottom:1px solid #f0f0f0; font-size:13px; color:#333; word-break:break-word;">
        ${item.name}
      </td>
      <td class="cell col-qty" style="padding:10px 0; border-bottom:1px solid #f0f0f0; font-size:13px; color:#666; text-align:center; width:48px; white-space:nowrap;">
        ${item.quantity}
      </td>
      <td class="cell col-price" style="padding:10px 0; border-bottom:1px solid #f0f0f0; font-size:13px; color:#333; text-align:right; width:110px; white-space:nowrap;">
        ${fmt(item.price * item.quantity)}
      </td>
    </tr>
  `).join('')
  // width="100%" as an attribute (not only CSS) keeps Outlook honest, and the
  // fixed narrow columns stop long product names from pushing the price
  // off-screen on a phone.
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;max-width:100%;border-collapse:collapse;margin-bottom:24px;table-layout:auto;">
      <thead>
        <tr>
          <th class="cell-head" style="font-size:10px;letter-spacing:2px;color:#999;font-weight:400;text-align:left;padding-bottom:12px;border-bottom:2px solid #000;">
            ${pick4(lang, 'PRODUCTO', 'PRODUCT', 'PRODUIT', 'PRODOTTO')}
          </th>
          <th class="cell-head col-qty" style="font-size:10px;letter-spacing:2px;color:#999;font-weight:400;text-align:center;padding-bottom:12px;border-bottom:2px solid #000;width:48px;">
            ${pick4(lang, 'CANT.', 'QTY', 'QTÉ', 'Q.TÀ')}
          </th>
          <th class="cell-head col-price" style="font-size:10px;letter-spacing:2px;color:#999;font-weight:400;text-align:right;padding-bottom:12px;border-bottom:2px solid #000;width:110px;">
            ${pick4(lang, 'PRECIO', 'PRICE', 'PRIX', 'PREZZO')}
          </th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `
}

function totalsTableHtml(data: OrderEmailData, fmt: (n: number) => string, lang: string) {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin-bottom:40px;">
      <tr>
        <td style="font-size:13px;color:#666;padding:6px 0;">${pick4(lang, 'Subtotal', 'Subtotal', 'Sous-total', 'Subtotale')}</td>
        <td style="font-size:13px;color:#333;text-align:right;padding:6px 0;">${fmt(data.subtotal)}</td>
      </tr>
      <tr>
        <td style="font-size:13px;color:#666;padding:6px 0;">${pick4(lang, 'Envío', 'Shipping', 'Livraison', 'Spedizione')}</td>
        <td style="font-size:13px;color:#333;text-align:right;padding:6px 0;">
          ${data.shipping === 0 ? pick4(lang, 'Gratis', 'Free', 'Gratuite', 'Gratuita') : fmt(data.shipping)}
        </td>
      </tr>
      <tr style="border-top:1px solid #000;">
        <td style="font-size:15px;color:#000;font-weight:400;letter-spacing:1px;padding:14px 0 6px;">TOTAL</td>
        <td style="font-size:15px;color:#000;font-weight:400;text-align:right;padding:14px 0 6px;">${fmt(data.total)}</td>
      </tr>
    </table>
  `
}

// ── BUYER email: warm confirmation, thanking them, no internal info ─────────
function buildBuyerHtml(data: OrderEmailData, siteName: string, appUrl: string) {
  const lang = data.lang
  // Amounts arrive in USD; convert to ARS with the rate locked at purchase time
  const fmt  = (n: number) => formatMoney(
    data.currency === 'ARS' ? n * (data.arsRate ?? 1) : n,
    data.currency,
  )
  return `
    <!DOCTYPE html>
    <html>
    <head>${RESPONSIVE_HEAD}</head>
    <body style="margin:0;padding:0;background:#f9f8f6;font-family:Georgia,serif;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9f8f6;">
        <tr><td align="center" style="padding:0;">
      <table role="presentation" class="shell" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;margin:40px auto;background:#fff;">
        <tr><td class="pad" style="padding:48px 40px;">
        <div style="text-align:center;margin-bottom:40px;border-bottom:1px solid #eee;padding-bottom:32px;">
          <h1 class="brand" style="font-size:28px;font-weight:300;letter-spacing:8px;margin:0;color:#000;">${siteName}</h1>
        </div>

        <h2 class="h2" style="font-size:20px;font-weight:300;letter-spacing:2px;color:#000;margin:0 0 8px;">
          ${pick4(lang, 'Pedido Confirmado', 'Order Confirmed', 'Commande confirmée', 'Ordine confermato')}
        </h2>
        <p style="font-size:13px;color:#666;margin:0 0 32px;line-height:1.6;">
          ${pick4(lang,
            `Gracias${data.buyerName ? `, ${data.buyerName}` : ''}. Tu pedido ha sido confirmado y está siendo procesado. Te avisaremos cuando esté en camino.`,
            `Thank you${data.buyerName ? `, ${data.buyerName}` : ''}. Your order has been confirmed and is being processed. We'll let you know once it ships.`,
            `Merci${data.buyerName ? `, ${data.buyerName}` : ''}. Votre commande a été confirmée et est en cours de préparation. Nous vous préviendrons dès son expédition.`,
            `Grazie${data.buyerName ? `, ${data.buyerName}` : ''}. Il tuo ordine è stato confermato ed è in fase di elaborazione. Ti avviseremo quando sarà spedito.`,
          )}
        </p>

        <div style="background:#f9f8f6;padding:16px 20px;margin-bottom:32px;border-left:3px solid #000;">
          <p style="font-size:10px;letter-spacing:3px;color:#999;margin:0 0 4px;">
            ${pick4(lang, 'NUMERO DE PEDIDO', 'ORDER NUMBER', 'NUMÉRO DE COMMANDE', 'NUMERO D\'ORDINE')}
          </p>
          <p style="font-size:16px;font-weight:400;color:#000;margin:0;letter-spacing:1px;">
            #${data.orderId.slice(-8).toUpperCase()}
          </p>
        </div>

        ${itemsTableHtml(data.items, fmt, lang)}
        ${totalsTableHtml(data, fmt, lang)}

        <div style="text-align:center;margin-bottom:40px;">
          <a href="${appUrl}/${data.lang}/account/orders/${data.orderId}"
             class="cta" style="display:inline-block;background:#000;color:#fff;font-size:10px;letter-spacing:3px;padding:16px 40px;text-decoration:none;">
            ${pick4(lang, 'VER MI PEDIDO', 'VIEW MY ORDER', 'VOIR MA COMMANDE', 'VEDI IL MIO ORDINE')}
          </a>
        </div>

        <div style="border-top:1px solid #eee;padding-top:24px;text-align:center;">
          <p style="font-size:11px;color:#999;line-height:1.8;margin:0;">
            ${pick4(lang,
              `Gracias por comprar en ${siteName}. Si tenés alguna consulta, respondé este email.`,
              `Thank you for shopping with ${siteName}. If you have any questions, just reply to this email.`,
              `Merci d'avoir acheté sur ${siteName}. Pour toute question, répondez simplement à cet e-mail.`,
              `Grazie per aver acquistato su ${siteName}. Per qualsiasi domanda, rispondi a questa email.`,
            )}
          </p>
          <p style="font-size:10px;color:#ccc;letter-spacing:2px;margin:16px 0 0;">${siteName.toUpperCase()}</p>
        </div>
        </td></tr>
      </table>
        </td></tr>
      </table>
    </body>
    </html>
  `
}

// ── ADMIN email: internal notification, buyer contact info, operational tone
function buildAdminHtml(data: OrderEmailData, siteName: string, appUrl: string, deliveredToBuyer: boolean) {
  const lang = data.lang
  // Amounts arrive in USD; convert to ARS with the rate locked at purchase time
  const fmt  = (n: number) => formatMoney(
    data.currency === 'ARS' ? n * (data.arsRate ?? 1) : n,
    data.currency,
  )
  return `
    <!DOCTYPE html>
    <html>
    <head>${RESPONSIVE_HEAD}</head>
    <body style="margin:0;padding:0;background:#f4f4f4;font-family:-apple-system,Arial,sans-serif;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;">
        <tr><td align="center" style="padding:0;">
      <table role="presentation" class="shell" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;margin:24px auto;background:#fff;border:1px solid #e0e0e0;">
        <tr><td class="pad" style="padding:32px;">
        <p style="font-size:11px;letter-spacing:2px;color:#888;margin:0 0 4px;text-transform:uppercase;">
          ${pick4(lang, 'Nuevo pedido', 'New order', 'Nouvelle commande', 'Nuovo ordine')} — ${siteName}
        </p>
        <h2 style="font-size:18px;font-weight:600;color:#111;margin:0 0 20px;">
          #${data.orderId.slice(-8).toUpperCase()}
        </h2>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;font-size:13px;color:#333;margin-bottom:20px;">
          <tr><td class="cell" style="padding:4px 0;color:#777;width:110px;white-space:nowrap;">${pick4(lang, 'Comprador', 'Buyer', 'Acheteur', 'Acquirente')}</td><td class="cell" style="padding:4px 0;word-break:break-word;">${data.buyerName || '—'}</td></tr>
          <tr><td style="padding:4px 0;color:#777;">Email</td><td class="cell" style="padding:4px 0;word-break:break-word;"><a href="mailto:${data.buyerEmail}">${data.buyerEmail}</a></td></tr>
          <tr><td style="padding:4px 0;color:#777;">${pick4(lang, 'Idioma', 'Language', 'Langue', 'Lingua')}</td><td class="cell" style="padding:4px 0;word-break:break-word;">${data.lang.toUpperCase()}</td></tr>
        </table>

        ${itemsTableHtml(data.items, fmt, lang)}
        ${totalsTableHtml(data, fmt, lang)}

        ${!deliveredToBuyer ? `
        <div style="background:#fff8e7;border:1px solid #f0e0a0;padding:12px 16px;margin-bottom:20px;font-size:11px;color:#806000;">
          ${pick4(lang,
            `Plan free de Resend: este email de confirmación NO llegó al comprador. Solo vos lo estás recibiendo. Verificá un dominio en resend.com/domains para que el comprador reciba su propia confirmación.`,
            `Resend free plan: this confirmation email did NOT reach the buyer. Only you are receiving it. Verify a domain at resend.com/domains so the buyer gets their own confirmation.`,
            `Offre gratuite Resend : cet e-mail de confirmation n'a PAS été remis à l'acheteur. Vous seul le recevez. Vérifiez un domaine sur resend.com/domains pour que l'acheteur reçoive sa propre confirmation.`,
            `Piano gratuito di Resend: questa email di conferma NON è arrivata all'acquirente. La ricevi solo tu. Verifica un dominio su resend.com/domains affinché l'acquirente riceva la propria conferma.`,
          )}
        </div>` : ''}

        <div style="text-align:center;">
          <a href="${appUrl}/admin/orders"
             class="cta" style="display:inline-block;background:#111;color:#fff;font-size:11px;letter-spacing:1px;padding:12px 28px;text-decoration:none;">
            ${pick4(lang, 'VER EN ADMIN', 'VIEW IN ADMIN', 'VOIR DANS L\'ADMIN', 'VEDI NELL\'ADMIN')}
          </a>
        </div>
        </td></tr>
      </table>
        </td></tr>
      </table>
    </body>
    </html>
  `
}

export async function sendOrderConfirmation(data: OrderEmailData) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) { console.warn('[Order email] RESEND_API_KEY not set'); return }

  const siteName = await getSiteName()
  const appUrl   = await getAppUrl()
  const resend   = new Resend(apiKey)
  const lang     = data.lang
  const shortId  = data.orderId.slice(-8).toUpperCase()

  const buyerSubject = pick4(lang, `Pedido confirmado #${shortId} - ${siteName}`, `Order confirmed #${shortId} - ${siteName}`, `Commande confirmée #${shortId} - ${siteName}`, `Ordine confermato #${shortId} - ${siteName}`)
  const adminSubject = pick4(lang, `Nuevo pedido #${shortId} - ${siteName}`, `New order #${shortId} - ${siteName}`, `Nouvelle commande #${shortId} - ${siteName}`, `Nuovo ordine #${shortId} - ${siteName}`)

  // Al comprador se le intenta mandar SIEMPRE su confirmacion. Con el remitente de prueba de
  // Resend (plan gratis) solo se entrega si su direccion es la duena de la cuenta, como en las
  // pruebas; a cualquier otra Resend la rechaza. Eso no es grave: se anota en el log y el admin
  // recibe igual su aviso, que indica si el comprador lo recibio o no.
  // Ojo: Resend NO lanza una excepcion cuando rechaza un envio, devuelve { error }.
  let deliveredToBuyer = false
  if (data.buyerEmail) {
    try {
      const { error } = await resend.emails.send({
        from:    `${siteName} <${FROM}>`,
        to:      [data.buyerEmail],
        replyTo: ADMIN_TO,   // el pie del correo invita a responder, y no-reply@ no recibe correo: las respuestas llegan al administrador
        subject: buyerSubject,
        html:    buildBuyerHtml(data, siteName, appUrl),
      })
      if (error) {
        console.warn(`[Order email] Buyer email NOT delivered for order ${data.orderId} (${data.buyerEmail}): ${error.message}`)
      } else {
        deliveredToBuyer = true
        console.log(`[Order email] Buyer email sent for order ${data.orderId} to ${data.buyerEmail}`)
      }
    } catch (err: any) {
      console.warn(`[Order email] Buyer email failed for order ${data.orderId}:`, err.message)
    }
  }

  // El admin siempre recibe el aviso operativo (contenido distinto al del comprador)
  try {
    const { error } = await resend.emails.send({
      from:    `${siteName} <${FROM}>`,
      to:      [ADMIN_TO],
      subject: adminSubject,
      html:    buildAdminHtml(data, siteName, appUrl, deliveredToBuyer),
    })
    if (error) console.error(`[Order email] Admin email NOT delivered for order ${data.orderId}: ${error.message}`)
    else console.log(`[Order email] Admin email sent for order ${data.orderId}`)
  } catch (err: any) {
    console.error('[Order email] Failed:', err.message)
  }
}
