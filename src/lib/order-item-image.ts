type Img = { url: string; color?: string | null; videoUrl?: string | null }

const norm = (s?: string | null) =>
  (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()

/** Imagen del item de un pedido: la guardada al comprar; si no hay (pedidos viejos),
 *  la del color de la variante; si no, la primera. */
export function orderItemImage<T extends Img>(
  saved: string | null | undefined,
  images: T[],
  color?: string | null,
): { url: string } | undefined {
  if (saved) return { url: saved }
  const c = norm(color)
  if (c) {
    const same = images.filter(im => norm(im.color) === c)
    const pick = same.find(im => !im.videoUrl) ?? same[0]
    if (pick) return pick
  }
  return images[0]
}
