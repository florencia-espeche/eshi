import { pick4 } from '@/i18n/pick'
export interface NewsletterTemplate {
  id:          string
  name:        string
  description: string
  build:       (vars: TemplateVars) => string
}

export interface TemplateVars {
  siteName:   string
  subject:    string
  body:       string
  imageUrl1?: string
  imageUrl2?: string
  imageUrl3?: string
  ctaLabel?:  string
  ctaUrl?:    string
  lang:       string
  appUrl:     string
}

const BASE = `
  <html><head><meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <meta name="color-scheme" content="light"/>
  </head>`

const FOOTER = (appUrl: string, lang: string, isEs: boolean, siteName: string) => `
  <div style="background:#000;padding:32px 40px;text-align:center;">
    <p style="color:#fff;font-size:22px;font-weight:300;letter-spacing:8px;margin:0 0 6px;">${siteName.toUpperCase()}</p>
    <p style="color:#666;font-size:9px;letter-spacing:3px;margin:0 0 20px;">${siteName.toUpperCase()} COUTURE</p>
    <a href="${appUrl}" style="color:#888;font-size:10px;letter-spacing:2px;text-decoration:none;display:inline-block;margin:0 12px;">
      ${pick4(lang, 'VISITAR TIENDA', 'VISIT STORE', 'VISITER LA BOUTIQUE', 'VISITA IL NEGOZIO')}
    </a>
    <span style="color:#444;">|</span>
    <a href="${appUrl}/api/newsletter/unsubscribe?email={{EMAIL}}&lang=${lang}" style="color:#888;font-size:10px;letter-spacing:2px;text-decoration:none;display:inline-block;margin:0 12px;">
      ${pick4(lang, 'CANCELAR SUSCRIPCION', 'UNSUBSCRIBE', 'SE DÉSABONNER', 'ANNULLA ISCRIZIONE')}
    </a>
  </div>`

// ── Template 1: Editorial - full-width hero + text ────────────────────────
const editorial: NewsletterTemplate = {
  id:          'editorial',
  name:        'Editorial Fashion',
  description: 'Hero imagen grande + texto centrado + CTA. Clasico de moda.',
  build: ({ siteName, subject, body, imageUrl1, imageUrl2, ctaLabel, ctaUrl, lang, appUrl }) => {
    const isEs    = lang === 'es'
    const cta     = ctaLabel || pick4(lang, 'Descubrir', 'Discover', 'Découvrir', 'Scopri')
    const href    = ctaUrl || appUrl
    const bodyHtml = body.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>')

    return `${BASE}
    <body style="margin:0;padding:0;background:#f5f4f1;font-family:Georgia,serif;">
      <div style="max-width:600px;margin:0 auto;background:#fff;">

        <!-- Header -->
        <div style="background:#fff;padding:24px 40px;text-align:center;border-bottom:1px solid #e8e8e8;">
          <p style="font-size:24px;font-weight:300;letter-spacing:10px;margin:0;color:#000;">${siteName.toUpperCase()}</p>
        </div>

        <!-- Hero image -->
        ${imageUrl1 ? `
        <div style="width:100%;overflow:hidden;line-height:0;">
          <img src="${imageUrl1}" alt="" style="width:100%;max-height:520px;object-fit:cover;display:block;"/>
        </div>` : `<div style="width:100%;height:320px;background:#e8e5e0;display:flex;align-items:center;justify-content:center;">
          <p style="color:#aaa;font-size:11px;letter-spacing:2px;">IMAGEN PRINCIPAL</p></div>`}

        <!-- Content -->
        <div style="padding:52px 52px 40px;text-align:center;">
          <h1 style="font-size:28px;font-weight:300;letter-spacing:3px;color:#000;margin:0 0 28px;line-height:1.3;">${subject}</h1>
          <div style="font-size:15px;color:#555;line-height:1.9;margin:0 0 36px;text-align:left;">${bodyHtml}</div>
          <a href="${href}" style="display:inline-block;background:#000;color:#fff;font-size:10px;letter-spacing:4px;padding:16px 52px;text-decoration:none;">${cta.toUpperCase()}</a>
        </div>

        <!-- Secondary image -->
        ${imageUrl2 ? `
        <div style="padding:0 40px 40px;">
          <img src="${imageUrl2}" alt="" style="width:100%;max-height:360px;object-fit:cover;display:block;"/>
        </div>` : ''}

        ${FOOTER(appUrl, lang, isEs, siteName)}
      </div>
    </body></html>`
  }
}

// ── Template 2: Lookbook - 2 columnas de imágenes + texto lateral ─────────
const lookbook: NewsletterTemplate = {
  id:          'lookbook',
  name:        'Lookbook',
  description: 'Grid 2 columnas con imagenes + texto al costado. Ideal para colecciones.',
  build: ({ siteName, subject, body, imageUrl1, imageUrl2, imageUrl3, ctaLabel, ctaUrl, lang, appUrl }) => {
    const isEs    = lang === 'es'
    const cta     = ctaLabel || pick4(lang, 'Ver Coleccion', 'View Collection', 'Voir la collection', 'Vedi la collezione')
    const href    = ctaUrl || appUrl
    const bodyHtml = body.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>')

    const imgBlock = (url: string | undefined, alt: string) =>
      url
        ? `<img src="${url}" alt="${alt}" style="width:100%;height:260px;object-fit:cover;display:block;"/>`
        : `<div style="width:100%;height:260px;background:#e8e5e0;display:flex;align-items:center;justify-content:center;"><p style="color:#aaa;font-size:10px;letter-spacing:2px;">${alt.toUpperCase()}</p></div>`

    return `${BASE}
    <body style="margin:0;padding:0;background:#f5f4f1;font-family:Georgia,serif;">
      <div style="max-width:600px;margin:0 auto;background:#fff;">

        <div style="background:#fff;padding:24px 40px;text-align:center;border-bottom:1px solid #e8e8e8;">
          <p style="font-size:24px;font-weight:300;letter-spacing:10px;margin:0;">${siteName.toUpperCase()}</p>
        </div>

        <!-- Subject bar -->
        <div style="padding:36px 48px 8px;text-align:center;">
          <h1 style="font-size:26px;font-weight:300;letter-spacing:3px;color:#000;margin:0;line-height:1.3;">${subject}</h1>
        </div>

        <!-- 2-col image grid -->
        <div style="display:table;width:100%;padding:24px 32px 0;box-sizing:border-box;">
          <div style="display:table-cell;width:50%;padding-right:8px;vertical-align:top;">
            ${imgBlock(imageUrl1, 'Look 1')}
          </div>
          <div style="display:table-cell;width:50%;padding-left:8px;vertical-align:top;">
            ${imgBlock(imageUrl2, 'Look 2')}
          </div>
        </div>

        <!-- Full width 3rd image -->
        ${imageUrl3 ? `<div style="padding:16px 32px 0;"><img src="${imageUrl3}" alt="" style="width:100%;height:200px;object-fit:cover;display:block;"/></div>` : ''}

        <!-- Text + CTA -->
        <div style="padding:40px 48px 48px;">
          <div style="font-size:14px;color:#555;line-height:1.9;margin:0 0 32px;">${bodyHtml}</div>
          <div style="text-align:center;">
            <a href="${href}" style="display:inline-block;background:#000;color:#fff;font-size:10px;letter-spacing:4px;padding:14px 48px;text-decoration:none;">${cta.toUpperCase()}</a>
          </div>
        </div>

        ${FOOTER(appUrl, lang, isEs, siteName)}
      </div>
    </body></html>`
  }
}

// ── Template 3: Minimal - solo texto, tipografía de la marca, sin imágenes ─
const minimal: NewsletterTemplate = {
  id:          'minimal',
  name:        'Minimal',
  description: 'Solo tipografia, sin imagenes. Para anuncios, eventos o mensajes exclusivos.',
  build: ({ siteName, subject, body, ctaLabel, ctaUrl, lang, appUrl }) => {
    const isEs    = lang === 'es'
    const cta     = ctaLabel || pick4(lang, 'Descubrir', 'Discover', 'Découvrir', 'Scopri')
    const href    = ctaUrl || appUrl
    const bodyHtml = body.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>')

    return `${BASE}
    <body style="margin:0;padding:0;background:#000;font-family:Georgia,serif;">
      <div style="max-width:580px;margin:0 auto;background:#000;">

        <div style="padding:48px 56px 32px;text-align:center;">
          <p style="font-size:26px;font-weight:300;letter-spacing:12px;margin:0 0 48px;color:#fff;">${siteName.toUpperCase()}</p>
          <div style="width:40px;height:1px;background:#666;margin:0 auto 48px;"></div>
          <h1 style="font-size:30px;font-weight:300;letter-spacing:3px;color:#fff;margin:0 0 36px;line-height:1.35;">${subject}</h1>
          <div style="font-size:15px;color:#aaa;line-height:1.9;margin:0 0 48px;text-align:left;">${bodyHtml}</div>
          <div style="width:40px;height:1px;background:#666;margin:0 auto 48px;"></div>
          <a href="${href}" style="display:inline-block;border:1px solid #fff;color:#fff;font-size:10px;letter-spacing:4px;padding:16px 52px;text-decoration:none;">${cta.toUpperCase()}</a>
        </div>

        <div style="padding:32px 56px;border-top:1px solid #222;text-align:center;">
          <p style="color:#444;font-size:9px;letter-spacing:3px;margin:0 0 12px;">${siteName.toUpperCase()} COUTURE</p>
          <a href="${appUrl}/api/newsletter/unsubscribe?email={{EMAIL}}&lang=${lang}" style="color:#444;font-size:9px;letter-spacing:2px;text-decoration:none;">
            ${pick4(lang, 'CANCELAR SUSCRIPCION', 'UNSUBSCRIBE', 'SE DÉSABONNER', 'ANNULLA ISCRIZIONE')}
          </a>
        </div>
      </div>
    </body></html>`
  }
}

export const TEMPLATES: NewsletterTemplate[] = [editorial, lookbook, minimal]
export const DEFAULT_TEMPLATE = 'editorial'
