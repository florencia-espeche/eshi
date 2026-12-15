import { Resend } from 'resend'
import { getSiteName } from '@/lib/site-name'
import { getAppUrl } from '@/lib/app-url'

// Aviso al administrador: se aprobó el pago de un pedido que ya se había cancelado por vencimiento
// (el comprador no terminó de pagar a tiempo) y ya no hay stock para reactivarlo. El comprador PAGÓ,
// así que hay que reembolsarle. Mismo remitente y destinatario que el mail de pedidos.

const FROM     = process.env.FROM_DOMAIN ?? 'onboarding@resend.dev'
const ADMIN_TO = process.env.ADMIN_EMAIL ?? 'orespeche@hotmail.com'

export interface PaidButCancelledAlert {
  orderId:     string
  buyerEmail?: string | null
  buyerName?:  string | null
  paymentId:   string
  provider:    'mercadopago' | 'stripe'
  /** Importes en USD (la moneda de guardado); con ARS se multiplican por arsRate. */
  total:       number
  currency:    'USD' | 'ARS'
  arsRate?:    number
  /** Lo que se pidió y cuánto hay hoy de cada cosa (available null = sin dato). */
  items:       { name: string; detail?: string; quantity: number; available: number | null }[]
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function money(a: PaidButCancelledAlert): string {
  if (a.currency === 'ARS') return 'ARS ' + new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(Math.round(a.total * (a.arsRate ?? 1)))
  return 'USD ' + new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(a.total)
}

export function buildPaidButCancelledHtml(a: PaidButCancelledAlert, siteName: string, appUrl: string): string {
  const where = a.provider === 'mercadopago'
    ? `Mercado Pago → Actividad → pago N° ${esc(a.paymentId)}`
    : `Stripe → Pagos → ${esc(a.paymentId)}`
  const rows = a.items.map(i => `
    <tr>
      <td style="padding:6px 0;border-bottom:1px solid #f0f0f0;font-size:13px;color:#333;">${esc(i.name)}${i.detail ? ` <span style="color:#888;">(${esc(i.detail)})</span>` : ''}</td>
      <td style="padding:6px 0;border-bottom:1px solid #f0f0f0;font-size:13px;color:#333;text-align:right;white-space:nowrap;">pidió ${i.quantity} · hay ${i.available === null ? '—' : i.available}</td>
    </tr>`).join('')
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#f4f4f4;font-family:-apple-system,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;"><tr><td align="center">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;margin:24px auto;background:#fff;border:1px solid #e0e0e0;"><tr><td style="padding:28px;">
    <p style="font-size:11px;letter-spacing:2px;color:#b45309;margin:0 0 4px;text-transform:uppercase;">Hay que reembolsar — ${esc(siteName)}</p>
    <h2 style="font-size:18px;font-weight:600;color:#111;margin:0 0 16px;">Pago recibido en el pedido cancelado #${esc(a.orderId.slice(-8).toUpperCase())}</h2>
    <p style="font-size:13px;color:#333;line-height:1.6;margin:0 0 16px;">
      El comprador no terminó de pagar a tiempo y el pedido se canceló solo, devolviendo el stock. Después su pago
      <strong>se aprobó</strong>, pero ya no hay stock suficiente para reactivar el pedido. El pedido sigue
      <strong>cancelado</strong> y el dinero ya está cobrado: hay que reembolsarlo.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;color:#333;margin-bottom:16px;">
      <tr><td style="padding:3px 0;color:#777;width:110px;">Comprador</td><td>${esc(a.buyerName || '—')}</td></tr>
      <tr><td style="padding:3px 0;color:#777;">Email</td><td>${a.buyerEmail ? `<a href="mailto:${esc(a.buyerEmail)}">${esc(a.buyerEmail)}</a>` : '—'}</td></tr>
      <tr><td style="padding:3px 0;color:#777;">Importe</td><td><strong>${esc(money(a))}</strong></td></tr>
      <tr><td style="padding:3px 0;color:#777;">Dónde reembolsar</td><td>${where}</td></tr>
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">${rows}</table>
    <div style="text-align:center;"><a href="${esc(appUrl)}/admin/orders" style="display:inline-block;background:#111;color:#fff;font-size:11px;letter-spacing:1px;padding:12px 28px;text-decoration:none;">VER EN ADMIN</a></div>
  </td></tr></table></td></tr></table>
</body></html>`
}

/** Nunca lanza: un fallo del mail no puede romper el procesamiento del pago. */
export async function sendPaidButCancelledAlert(a: PaidButCancelledAlert): Promise<boolean> {
  try {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) { console.warn('[Order alert] RESEND_API_KEY no está definida: no se pudo avisar del pedido', a.orderId); return false }
    const siteName = await getSiteName()
    const appUrl   = await getAppUrl()
    const { error } = await new Resend(apiKey).emails.send({
      from:    `${siteName} <${FROM}>`,
      to:      [ADMIN_TO],
      subject: `Hay que reembolsar: pago en pedido cancelado #${a.orderId.slice(-8).toUpperCase()} - ${siteName}`,
      html:    buildPaidButCancelledHtml(a, siteName, appUrl),
    })
    if (error) { console.error(`[Order alert] El aviso del pedido ${a.orderId} NO se entregó: ${error.message}`); return false }
    return true
  } catch (e: any) {
    console.error('[Order alert] falló el aviso del pedido', a.orderId, e?.message ?? e)
    return false
  }
}
