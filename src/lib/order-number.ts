// Número de pedido que ve el comprador. Tiene que ser EL MISMO en todas las
// pantallas del sitio, en el correo de confirmación, en la tabla del admin y en
// la app: se usan los últimos 8 caracteres del identificador.
//
// No se usan los primeros: el comienzo de estos identificadores se arma con la
// hora de creación, así que dos pedidos hechos el mismo día empiezan casi igual.
// Los últimos 8 son la parte aleatoria y distinguen un pedido de otro.
export function formatOrderNumber(id: string): string {
  return '#' + id.slice(-8).toUpperCase()
}
