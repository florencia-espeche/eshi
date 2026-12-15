// Antes vivían adentro de src/app/admin/orders/page.tsx y se exportaban
// desde ahí — Next.js valida qué puede exportar un archivo page.tsx
// (default, metadata, generateStaticParams, etc.) y rechaza cualquier otro
// export nombrado como este, rompiendo el build. Se usan en dos lugares
// (la página y OrdersTable.tsx), así que quedan acá como fuente común.
//
// El orden de STATUS_GROUPS es el orden de las pestañas del admin y sigue el
// recorrido del envío: Pagados, Enviados, En distribución, Confirmados.

export const STATUS_GROUPS = {
  pendpago:    { label: 'Pend. de Pago',   statuses: ['PENDING'],     color: 'text-amber-600',     bg: 'bg-amber-50',     border: 'border-amber-200'     },
  pagados:     { label: 'Pagados',          statuses: ['PAID'],        color: 'text-blue-600',      bg: 'bg-blue-50',      border: 'border-blue-200'      },
  enviados:    { label: 'Enviados',         statuses: ['SHIPPED'],     color: 'text-cyan-600',      bg: 'bg-cyan-50',      border: 'border-cyan-200'      },
  pendientes:  { label: 'En distribución',  statuses: ['PROCESSING'],  color: 'text-indigo-600',    bg: 'bg-indigo-50',    border: 'border-indigo-200'    },
  confirmados: { label: 'Confirmados',      statuses: ['DELIVERED'],   color: 'text-green-600',     bg: 'bg-green-50',     border: 'border-green-200'     },
  devoluciones:{ label: 'Devoluciones',     statuses: ['REFUNDED'],    color: 'text-red-600',       bg: 'bg-red-50',       border: 'border-red-200'       },
  archivados:  { label: 'Archivados',       statuses: ['CANCELLED'],   color: 'text-dior-gray-500', bg: 'bg-dior-gray-50', border: 'border-dior-gray-200' },
}

export const STATUS_LABELS: Record<string, string> = {
  PENDING:    'Pendiente',
  PAID:       'Pagado',
  PROCESSING: 'En distribución',
  SHIPPED:    'Enviado',
  DELIVERED:  'Entregado / Confirmado',
  CANCELLED:  'Archivado / Cancelado',
  REFUNDED:   'Devolución',
}
