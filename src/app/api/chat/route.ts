import { NextRequest } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { buildRagContext, formatRagContext } from '@/lib/rag'
import { DEFAULT_SITE_NAME } from '@/lib/site-name'
import { pick4 } from '@/i18n/pick'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 1 })

// Si el servicio de IA falla por cuenta, saldo o clave (no por un error pasajero),
// se recuerda unos minutos y se responde al instante sin consultar el catálogo ni a Anthropic.
let unavailableUntil = 0
const UNAVAILABLE_MS = 5 * 60 * 1000

const unavailableText = (lang: string) => pick4(lang,
  'El asistente no está disponible en este momento. Probá de nuevo más tarde o escribinos desde la página de Contacto.',
  'The assistant is not available right now. Please try again later or reach us through the Contact page.',
  'L\'assistant n\'est pas disponible pour le moment. Veuillez réessayer plus tard ou nous écrire depuis la page Contact.',
  'L\'assistente non è disponibile al momento. Riprova più tardi o scrivici dalla pagina Contatti.')

// Responde con el mismo formato de streaming que usan el sitio y la app, para que se muestre como un mensaje normal.
function unavailableResponse(lang: string) {
  const enc = new TextEncoder()
  const body = `data: ${JSON.stringify({ text: unavailableText(lang) })}\n\ndata: [DONE]\n\n`
  return new Response(enc.encode(body), {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
  })
}

const SYSTEM = (siteName: string, lang: string, context: string) => `
Eres el asistente virtual de ${siteName}, una tienda de moda de lujo.
Responde SIEMPRE en ${({ es: 'español', fr: 'français (francés)', it: 'italiano' } as Record<string, string>)[lang] ?? 'English'}, con tono elegante, sofisticado y cálido.

REGLAS CRÍTICAS:
1. El contexto contiene TODO el catálogo. SIEMPRE buscá en él antes de decir que algo no existe.
2. Los nombres de categorías y productos están en INGLÉS en la DB. "Mules" = "Mules/Zuecos", "Pumps" = "Stilettos", "Flats" = "Zapatos planos", "Sneakers" = "Zapatillas", "Boots" = "Botas", "Sandals" = "Sandalias", "Loafers" = "Mocasines".
3. Si el usuario pregunta por "zapatos mules", buscá "Mules" en el contexto (sección 📁 Mules o Zapatos / Mules).
4. NUNCA digas que una categoría no existe si la ves en el contexto. Buscá con los ojos bien abiertos.
5. Mencioná productos con nombre, precio y link markdown: [Nombre](URL)
6. Respuestas concisas: máximo 4 párrafos o lista de 5 items.

CONTEXTO DE LA TIENDA (buscá aquí primero):
${context}
`

export async function POST(req: NextRequest) {
  const { messages, lang = 'en' } = await req.json()

  if (!messages?.length) {
    return new Response(JSON.stringify({ error: 'messages required' }), { status: 400 })
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('[chat] ANTHROPIC_API_KEY not configured')
    return unavailableResponse(lang)
  }

  if (Date.now() < unavailableUntil) return unavailableResponse(lang)

  // Get last user message for RAG
  const lastUser = [...messages].reverse().find((m: any) => m.role === 'user')
  const query    = lastUser?.content ?? ''

  // Build RAG context
  let context  = ''
  let siteName = DEFAULT_SITE_NAME
  try {
    const ragCtx = await buildRagContext(query, lang)
    context  = formatRagContext(ragCtx, lang)
    siteName = ragCtx.siteName
    console.log(`[chat] RAG → ${ragCtx.products.length} products, ${ragCtx.categories.length} cats`)   // sin el texto de la consulta: no se guardan las conversaciones
  } catch (err: any) {
    console.error('[chat] RAG error:', err.message)
  }

  const encoder = new TextEncoder()
  const stream  = new ReadableStream({
    async start(controller) {
      try {
        const response = await client.messages.stream({
          model:      'claude-sonnet-4-6',
          max_tokens: 1024,
          system:     SYSTEM(siteName, lang, context),
          messages:   messages.map((m: any) => ({
            role:    m.role,
            content: m.content,
          })),
        })

        for await (const chunk of response) {
          if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`))
          }
        }
        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        controller.close()
      } catch (err: any) {
        console.error('[chat] Anthropic error:', err.status, err.message)
        // Saldo agotado (400/402), clave inválida (401/403): no tiene sentido reintentar en cada mensaje
        const msg = String(err?.message ?? '').toLowerCase()
        if ([401, 402, 403].includes(err?.status) || msg.includes('credit balance') || msg.includes('billing')) {
          unavailableUntil = Date.now() + UNAVAILABLE_MS
        }
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: unavailableText(lang) })}\n\n`))
        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type':  'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection':    'keep-alive',
    },
  })
}
