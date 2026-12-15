/**
 * Built-in copy for the pages linked from the footer.
 *
 * Used only when the matching Page row is absent from the database, so a fresh
 * install never shows a 404. Anything saved in Admin → Páginas takes precedence.
 */
export interface DefaultPage {
  title:     string
  titleEs:   string
  content:   string
  contentEs: string
}

export const DEFAULT_PAGES: Record<string, DefaultPage> = {
  stores: {
    title:   'Store Locator',
    titleEs: 'Nuestras Tiendas',
    content: `Visit us in person and let our teams guide you through the collections.

Flagship Boutique — Av. Alvear 1883, Recoleta, Buenos Aires
Monday to Saturday, 10:00 – 20:00 · Sunday, 12:00 – 19:00

Shopping Gallery — Level 2, Unicenter, Martínez, Buenos Aires
Every day, 10:00 – 22:00

Córdoba — Av. Hipólito Yrigoyen 123, Nueva Córdoba
Monday to Saturday, 10:00 – 20:00

Personal appointments are available on request. Write to us and we will arrange a private visit with one of our client advisors.`,
    contentEs: `Visitanos en persona y dejá que nuestros equipos te guíen por las colecciones.

Boutique Principal — Av. Alvear 1883, Recoleta, Buenos Aires
Lunes a sábado, 10:00 – 20:00 · Domingos, 12:00 – 19:00

Galería Comercial — Nivel 2, Unicenter, Martínez, Buenos Aires
Todos los días, 10:00 – 22:00

Córdoba — Av. Hipólito Yrigoyen 123, Nueva Córdoba
Lunes a sábado, 10:00 – 20:00

Ofrecemos citas personales a pedido. Escribinos y coordinamos una visita privada con uno de nuestros asesores.`,
  },

  heritage: {
    title:   'Our Heritage',
    titleEs: 'Nuestra Historia',
    content: `Every piece we make carries the memory of the hands that shaped it.

Our ateliers were founded on a simple conviction: that clothing should give the person wearing it a sense of ease and of occasion at the same time. That belief still governs every decision we take, from the first sketch to the final stitch.

The archive holds thousands of drawings, toiles and finished garments. It is not a museum. Our designers return to it constantly, drawing a line, a proportion or a gesture forward into something new.

The artisans who work with us train for years before they touch a finished piece. Some techniques in our workshops have been passed from one pair of hands to the next for decades, and cannot be written down.`,
    contentEs: `Cada pieza que hacemos lleva la memoria de las manos que la formaron.

Nuestros talleres nacieron de una convicción simple: que la ropa debe dar a quien la usa una sensación de comodidad y de ocasión al mismo tiempo. Esa idea sigue guiando cada decisión que tomamos, desde el primer boceto hasta la última puntada.

El archivo guarda miles de dibujos, moldes y prendas terminadas. No es un museo. Nuestros diseñadores vuelven a él constantemente, y traen hacia adelante una línea, una proporción o un gesto para convertirlo en algo nuevo.

Los artesanos que trabajan con nosotros se forman durante años antes de tocar una pieza terminada. Algunas técnicas de nuestros talleres se transmitieron de unas manos a otras durante décadas, y no pueden escribirse.`,
  },

  sustainability: {
    title:   'Sustainability',
    titleEs: 'Sustentabilidad',
    content: `We would rather make fewer things and make them last.

Materials — We trace our fibres and leathers back to their source. Suppliers who cannot tell us where a material came from do not work with us. We favour natural, recycled and low-impact materials wherever the piece allows it.

Production — Our workshops run on renewable energy and we produce in limited runs rather than volume. Offcuts are collected and reused in smaller goods and accessories.

Repair — The most sustainable garment is the one you keep. We repair and restore anything we have made, regardless of when you bought it. Bring a piece to any boutique or write to us to arrange a collection.

Packaging — Our boxes and garment bags are made from recycled material and are recyclable in turn. We have removed single-use plastic from every shipment.`,
    contentEs: `Preferimos hacer menos cosas y que duren.

Materiales — Rastreamos nuestras fibras y cueros hasta su origen. Los proveedores que no pueden decirnos de dónde viene un material no trabajan con nosotros. Elegimos materiales naturales, reciclados y de bajo impacto siempre que la pieza lo permita.

Producción — Nuestros talleres funcionan con energía renovable y producimos en series limitadas en lugar de volumen. Los recortes se juntan y se reutilizan en accesorios y piezas pequeñas.

Reparación — La prenda más sustentable es la que conservás. Reparamos y restauramos todo lo que hicimos, sin importar cuándo lo compraste. Llevá la pieza a cualquier boutique o escribinos para coordinar un retiro.

Embalaje — Nuestras cajas y fundas están hechas con material reciclado y son reciclables a su vez. Eliminamos el plástico de un solo uso de todos nuestros envíos.`,
  },

  careers: {
    title:   'Careers',
    titleEs: 'Trabajá con Nosotros',
    content: `We are looking for people who care about how things are made.

Ateliers and craft — Cutters, seamstresses, leather workers and finishers. We train from the ground up; what we ask for is patience and an eye for detail.

Design and studio — Designers, pattern makers and studio assistants working alongside our creative direction.

Boutiques and client care — Client advisors and boutique managers. This is the part of the house our clients actually meet, and we staff it accordingly.

Support functions — Logistics, finance, digital, marketing and administration.

To apply, write to us with your CV and a short note about what interests you. We read everything that arrives and answer when there is a match.`,
    contentEs: `Buscamos personas a las que les importe cómo se hacen las cosas.

Talleres y oficio — Cortadores, costureras, marroquineros y terminadores. Formamos desde cero; lo que pedimos es paciencia y ojo para el detalle.

Diseño y estudio — Diseñadores, moldistas y asistentes de estudio trabajando junto a nuestra dirección creativa.

Boutiques y atención al cliente — Asesores y responsables de boutique. Es la parte de la casa que nuestros clientes conocen de verdad, y la cubrimos en consecuencia.

Áreas de apoyo — Logística, finanzas, digital, marketing y administración.

Para postularte, escribinos con tu CV y unas líneas sobre lo que te interesa. Leemos todo lo que llega y respondemos cuando hay coincidencia.`,
  },

  terms: {
    title:   'Terms & Conditions',
    titleEs: 'Términos y Condiciones',
    content: `By using this site and placing an order you accept the terms set out below.

Orders — An order is confirmed once payment has been approved. We may decline an order if the item is no longer available or if we cannot verify the payment.

Prices — Prices are shown in the currency indicated at checkout and include applicable taxes unless stated otherwise. We may change prices at any time, but never after your order has been confirmed.

Payment — We accept the methods offered at checkout. Payments are handled by certified providers; we never store your card details.

Delivery — Delivery times and costs are shown before you confirm the order. Responsibility for the goods passes to you on delivery.

Returns — You may return unworn items in their original packaging within 30 days of receipt. Made-to-order and personalised pieces cannot be returned.

Intellectual property — Images, text and designs on this site are protected and may not be reproduced without written permission.`,
    contentEs: `Al usar este sitio y realizar un pedido aceptás los términos que siguen.

Pedidos — Un pedido queda confirmado una vez aprobado el pago. Podemos rechazar un pedido si la pieza ya no está disponible o si no logramos verificar el pago.

Precios — Los precios se muestran en la moneda indicada al finalizar la compra e incluyen los impuestos aplicables salvo que se indique lo contrario. Podemos modificar precios en cualquier momento, nunca después de confirmado tu pedido.

Pago — Aceptamos los medios ofrecidos al finalizar la compra. Los pagos los procesan proveedores certificados; nunca guardamos los datos de tu tarjeta.

Entrega — Los plazos y costos de entrega se muestran antes de confirmar el pedido. La responsabilidad sobre la mercadería pasa a vos en el momento de la entrega.

Devoluciones — Podés devolver piezas sin usar en su embalaje original dentro de los 30 días de recibidas. Las piezas a medida o personalizadas no admiten devolución.

Propiedad intelectual — Las imágenes, textos y diseños de este sitio están protegidos y no pueden reproducirse sin autorización escrita.`,
  },

  cookies: {
    title:   'Cookie Policy',
    titleEs: 'Política de Cookies',
    content: `Cookies are small files placed on your device when you visit the site. We use them sparingly.

Essential — Keep you signed in, hold your bag between pages and protect the checkout. The site does not work without them, so they cannot be disabled.

Performance — Tell us anonymously which pages are used and where people get stuck, so we can improve them.

Preference — Remember your language and region so you do not have to choose again.

Marketing — Used to show relevant advertising on other sites. These are optional.

You can manage or delete cookies from your browser settings at any time. Disabling the essential ones will prevent you from signing in or completing a purchase.`,
    contentEs: `Las cookies son archivos pequeños que se guardan en tu dispositivo al visitar el sitio. Las usamos con moderación.

Esenciales — Mantienen tu sesión iniciada, conservan tu bolsa entre páginas y protegen el proceso de compra. El sitio no funciona sin ellas, por eso no pueden desactivarse.

Rendimiento — Nos indican de forma anónima qué páginas se usan y dónde la gente se traba, para poder mejorarlas.

Preferencias — Recuerdan tu idioma y región para que no tengas que elegirlos otra vez.

Marketing — Se usan para mostrar publicidad relevante en otros sitios. Son opcionales.

Podés gestionar o borrar las cookies desde la configuración de tu navegador cuando quieras. Si desactivás las esenciales no vas a poder iniciar sesión ni completar una compra.`,
  },

  accessibility: {
    title:   'Accessibility',
    titleEs: 'Accesibilidad',
    content: `We want this site to be usable by everyone, and we treat that as ongoing work rather than a finished task.

We aim to meet WCAG 2.1 Level AA. In practice that means the site can be navigated entirely by keyboard, images carry descriptive alternative text, headings follow a logical order, colour contrast is checked against the standard, and text can be enlarged through your browser without breaking the layout.

We test with screen readers and review new pages before they go live. Some older content may not yet meet the standard; where we find gaps we fix them.

If something on this site is difficult or impossible for you to use, please tell us. Describe what you were trying to do and what got in the way. We treat these reports as priority work and reply within two business days.`,
    contentEs: `Queremos que este sitio pueda usarlo cualquier persona, y lo tomamos como un trabajo continuo más que como una tarea terminada.

Apuntamos a cumplir WCAG 2.1 Nivel AA. En la práctica eso significa que el sitio puede recorrerse por completo con el teclado, que las imágenes llevan texto alternativo descriptivo, que los encabezados siguen un orden lógico, que el contraste de color se verifica contra el estándar y que el texto puede agrandarse desde el navegador sin romper el diseño.

Probamos con lectores de pantalla y revisamos las páginas nuevas antes de publicarlas. Algunos contenidos antiguos pueden no cumplir todavía; donde encontramos una falla, la corregimos.

Si algo de este sitio te resulta difícil o imposible de usar, contanos. Describí qué estabas intentando hacer y qué te lo impidió. Tratamos estos reportes como trabajo prioritario y respondemos dentro de dos días hábiles.`,
  },
}
