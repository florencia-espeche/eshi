// Mensajes comerciales de la ficha de producto. Todo lo que se promete al cliente esta aca, en un solo lugar:
// cambia los valores para que coincidan con lo que realmente ofrece el negocio, o pone un mensaje en false / '' para ocultarlo.
export const COMMERCE = {
  freeShipping: true,          // etiqueta verde y linea "Envio gratis"
  deliveryMinDays: 3,          // plazo de entrega estimado, en dias habiles
  deliveryMaxDays: 7,
  returnDays: 30,              // dias para devolver (0 oculta la etiqueta "Devolucion gratis")
  lowStockAt: 5,               // se muestra "Quedan N" cuando el stock de la variante elegida es igual o menor
  officialStore: true,         // banner oscuro "Tienda oficial"
  safePayments: true,          // linea "Pagos seguros"
}
