'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'

// Cache ARS rate for the session
let _arsRate: number | null = null
let _arsTime = 0

async function getArsRate(): Promise<number> {
  if (_arsRate && Date.now() - _arsTime < 300_000) return _arsRate
  try {
    const res = await fetch('/api/ars-rate', { next: { revalidate: 300 } })
    if (res.ok) {
      const { rate } = await res.json()
      _arsRate = rate; _arsTime = Date.now()
      return rate
    }
  } catch {}
  return _arsRate ?? 1000
}

export function useFormatPrice() {
  const params = useParams()
  const lang   = (params?.lang as string) ?? 'en'
  const [arsRate, setArsRate] = useState<number>(_arsRate ?? 1000)

  // `_arsRate` es una variable de módulo, compartida por TODO el proceso del
  // servidor — no es "por request". Si una request anterior (dentro de los
  // últimos 5 minutos) ya la dejó cacheada con una tasa real, el servidor la
  // usa tal cual en el render — pero el navegador, en su propia sesión,
  // vuelve a pedir la tasa fresca y muy probablemente obtiene un valor
  // LIGERAMENTE distinto (el dólar/peso fluctúa). Servidor y cliente
  // terminan mostrando números distintos en el MISMO primer render, y React
  // lo marca como error de hydration — pasaba SIEMPRE que el servidor tenía
  // algo cacheado, sin importar cuál fuera el valor de respaldo inicial.
  //
  // La solución real: no calcular NINGÚN precio en ARS hasta que el
  // componente ya esté montado en el cliente (después de la hidratación).
  // Así el servidor y el primer render del cliente SIEMPRE muestran lo
  // mismo (el placeholder), sin importar qué tasa tenga cada uno — la
  // conversión real aparece recién después, como una actualización post-
  // hydration normal, nunca como parte del árbol que React compara.
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (lang === 'es') getArsRate().then(setArsRate)
  }, [lang])

  return useCallback((price: number): string => {
    if (lang === 'es') {
      if (!mounted) {
        // Mismo placeholder en servidor Y en el primer render del cliente —
        // nunca depende de ninguna tasa cacheada de ningún lado.
        return 'ARS …'
      }
      return 'ARS ' + new Intl.NumberFormat('es-AR', {
        minimumFractionDigits: 0, maximumFractionDigits: 0,
      }).format(Math.round(price * arsRate))
    }
    return 'USD ' + new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(price)
  }, [lang, arsRate, mounted])
}
