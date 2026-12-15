import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()

interface PageSeed {
  slug: string
  title: string; titleEs: string
  content: string; contentEs: string
}

const PAGES: PageSeed[] = [
  {
    slug: 'about',
    title: 'About the House',
    titleEs: 'La Maison',
    content:
`Founded in Paris, the House has stood for elegance, craftsmanship and creative excellence for generations.

Every piece is created with meticulous attention to detail, combining heritage savoir-faire with a contemporary vision.

Our ateliers bring together skilled artisans whose expertise has been passed down through generations, ensuring that every garment, bag and accessory reflects the highest standards of quality.`,
    contentEs:
`Fundada en Paris, la Maison representa la elegancia, la artesania y la excelencia creativa desde hace generaciones.

Cada pieza se crea con una atencion meticulosa al detalle, combinando el saber hacer tradicional con una vision contemporanea.

Nuestros talleres reunen a artesanos expertos cuyo conocimiento se transmite de generacion en generacion, garantizando que cada prenda, bolso y accesorio refleje los mas altos estandares de calidad.`,
  },
  {
    slug: 'contact',
    title: 'Contact Us',
    titleEs: 'Contacto',
    content:
`Our client care team is available to assist you with any questions about our collections, orders or services.

Email: client.care@example.com
Phone: +1 (800) 555-0100
Hours: Monday to Saturday, 9am - 7pm

For styling advice or personal shopping appointments, please contact your nearest boutique directly.`,
    contentEs:
`Nuestro equipo de atencion al cliente esta disponible para ayudarte con cualquier consulta sobre nuestras colecciones, pedidos o servicios.

Email: client.care@example.com
Telefono: +54 (11) 5555-0100
Horario: Lunes a sabado, 9 a 19 hs

Para asesoramiento de estilo o turnos de personal shopping, comunicate directamente con tu boutique mas cercana.`,
  },
  {
    slug: 'shipping',
    title: 'Shipping & Returns',
    titleEs: 'Envios y Devoluciones',
    content:
`Complimentary delivery is offered on all orders, with an estimated delivery time of 2-5 business days.

All orders are carefully packaged in signature boxes, ready to be gifted or kept.

Should you wish to return an item, you have 30 days from the date of delivery to do so. Items must be unworn, with all tags attached and in their original packaging.

To initiate a return, please contact our client care team or visit your account orders page.`,
    contentEs:
`Ofrecemos envio gratuito en todos los pedidos, con un plazo estimado de entrega de 2 a 5 dias habiles.

Todos los pedidos se empaquetan cuidadosamente en cajas de la marca, listos para regalar o conservar.

Si deseas devolver un articulo, tenes 30 dias desde la fecha de entrega para hacerlo. Los articulos deben estar sin uso, con todas las etiquetas y en su embalaje original.

Para iniciar una devolucion, contacta a nuestro equipo de atencion al cliente o visita la seccion de pedidos de tu cuenta.`,
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    titleEs: 'Politica de Privacidad',
    content:
`We are committed to protecting your privacy and handling your personal data responsibly.

Information collected through this site is used solely to process orders, improve our services and personalize your experience.

We do not sell or share your personal information with third parties for marketing purposes without your consent.

You may request access to, correction of, or deletion of your personal data at any time by contacting our client care team.`,
    contentEs:
`Nos comprometemos a proteger tu privacidad y a tratar tus datos personales de manera responsable.

La informacion recopilada a traves de este sitio se utiliza unicamente para procesar pedidos, mejorar nuestros servicios y personalizar tu experiencia.

No vendemos ni compartimos tu informacion personal con terceros para fines de marketing sin tu consentimiento.

Podes solicitar el acceso, la correccion o la eliminacion de tus datos personales en cualquier momento contactando a nuestro equipo de atencion al cliente.`,
  },
  {
    slug: 'size-guide',
    title: 'Size Guide',
    titleEs: 'Guia de Talles',
    content:
`Ready-to-Wear: Sizes range from XXS to XXL. We recommend referring to the measurements below and, if between sizes, choosing the larger size for a more relaxed fit.

Shoes: Sizes range from 35 to 45 (EU sizing). If you are between two sizes, we recommend choosing the larger size.

For a personalized fitting recommendation, please contact our client care team with your usual measurements.`,
    contentEs:
`Prendas: los talles van de XXS a XXL. Recomendamos consultar las medidas y, si estas entre dos talles, elegir el mas grande para un calce mas holgado.

Calzado: los talles van del 35 al 45 (numeracion europea). Si estas entre dos numeros, recomendamos elegir el mas grande.

Para una recomendacion de talle personalizada, contacta a nuestro equipo de atencion al cliente con tus medidas habituales.`,
  },
]


// Extra pages linked from footer
const EXTRA_PAGES: PageSeed[] = [
  {
    slug: 'stores', title: 'Store Locator', titleEs: 'Localizador de Tiendas',
    content: `Find your nearest {{SITENAME}} boutique and experience the House in person.

Our boutiques are located in the world's most prestigious addresses, from Avenue Montaigne in Paris to Bond Street in London and Fifth Avenue in New York.

Please contact our client care team to find the boutique nearest to you and confirm opening hours.`,
    contentEs: `Encontra la boutique {{SITENAME}} mas cercana y vivia la experiencia de la Maison en persona.

Nuestras boutiques se encuentran en las direcciones mas prestigiosas del mundo, desde la Avenue Montaigne en Paris hasta Bond Street en Londres y la Quinta Avenida en Nueva York.

Contacta a nuestro equipo de atencion al cliente para encontrar la boutique mas cercana y confirmar los horarios de atencion.`,
  },
  {
    slug: 'heritage', title: '{{SITENAME}} Heritage', titleEs: 'Historia de {{SITENAME}}',
    content: `Christian {{SITENAME}} founded his fashion house on October 16, 1946, at 30 Avenue Montaigne in Paris.

On February 12, 1947, he presented his first collection, immediately dubbed the New Look by the press. The silhouette revolutionised post-war fashion and restored Paris to the centre of the fashion world.

Since then, the House has been shaped by a succession of creative directors, each bringing their own vision while honoring the founder's codes: craftsmanship, femininity, and an unwavering belief in beauty.`,
    contentEs: `Christian {{SITENAME}} fundo su casa de moda el 16 de octubre de 1946, en el numero 30 de la Avenue Montaigne en Paris.

El 12 de febrero de 1947 presento su primera coleccion, bautizada inmediatamente como el New Look por la prensa. La silueta revoluciono la moda de posguerra y devolvio a Paris el centro del mundo de la moda.

Desde entonces, la Maison ha sido moldeada por una sucesion de directores creativos, cada uno aportando su propia vision mientras honra los codigos del fundador: artesania, feminidad y una creencia inquebrantable en la belleza.`,
  },
  {
    slug: 'sustainability', title: 'Sustainability', titleEs: 'Sustentabilidad',
    content: `The House of {{SITENAME}} is committed to a responsible and sustainable approach across all areas of its activity.

We work to reduce our environmental footprint through responsible sourcing, circular design principles and partnerships with suppliers who share our values.

Our ateliers prioritise traditional craft techniques that respect both materials and artisans, ensuring that expertise built across generations is preserved.`,
    contentEs: `La Maison {{SITENAME}} esta comprometida con un enfoque responsable y sustentable en todas las areas de su actividad.

Trabajamos para reducir nuestra huella ambiental mediante el abastecimiento responsable, principios de diseno circular y asociaciones con proveedores que comparten nuestros valores.

Nuestros talleres priorizan tecnicas artesanales tradicionales que respetan tanto los materiales como los artesanos.`,
  },
  {
    slug: 'careers', title: 'Careers', titleEs: 'Empleo',
    content: `Join the House of {{SITENAME}} and become part of a team dedicated to excellence, creativity and the art of living beautifully.

We seek exceptional individuals who share our passion for craftsmanship, innovation and elegance. Opportunities exist across design, retail, communications, finance, technology and our ateliers worldwide.

To explore current opportunities, please contact our human resources team or visit the careers section of the official {{SITENAME}} website.`,
    contentEs: `Unite a la Maison {{SITENAME}} y forma parte de un equipo dedicado a la excelencia, la creatividad y el arte de vivir con belleza.

Buscamos personas excepcionales que compartan nuestra pasion por la artesania, la innovacion y la elegancia. Hay oportunidades en diseno, comercio minorista, comunicaciones, finanzas, tecnologia y nuestros talleres en todo el mundo.

Para explorar las oportunidades disponibles, contacta a nuestro equipo de recursos humanos.`,
  },
  {
    slug: 'terms', title: 'Terms & Conditions', titleEs: 'Terminos y Condiciones',
    content: `By accessing and using this website, you agree to be bound by these terms and conditions of use.

All content on this site is the property of Christian {{SITENAME}} Couture and is protected by intellectual property laws.

Prices and availability are subject to change without notice. We reserve the right to cancel any order in the event of pricing errors or stock unavailability.`,
    contentEs: `Al acceder y utilizar este sitio web, aceptas estar sujeto a estos terminos y condiciones de uso.

Todo el contenido de este sitio es propiedad de Christian {{SITENAME}} Couture y esta protegido por las leyes de propiedad intelectual.

Los precios y la disponibilidad estan sujetos a cambios sin previo aviso. Nos reservamos el derecho de cancelar cualquier pedido en caso de errores de precios o falta de stock.`,
  },
  {
    slug: 'cookies', title: 'Cookie Policy', titleEs: 'Politica de Cookies',
    content: `This website uses cookies to enhance your browsing experience and provide information about how the site is used.

Cookies are small files stored on your device that allow us to recognise your browser and remember your preferences.

You can control cookie settings through your browser. Disabling cookies may affect the functionality of certain features of this website.`,
    contentEs: `Este sitio web utiliza cookies para mejorar tu experiencia de navegacion y obtener informacion sobre como se utiliza el sitio.

Las cookies son pequenos archivos almacenados en tu dispositivo que nos permiten reconocer tu navegador y recordar tus preferencias.

Podes controlar la configuracion de cookies a traves de tu navegador. Deshabilitar las cookies puede afectar la funcionalidad de ciertas caracteristicas de este sitio.`,
  },
  {
    slug: 'accessibility', title: 'Accessibility', titleEs: 'Accesibilidad',
    content: `The House of {{SITENAME}} is committed to making its digital platforms accessible to all users, including those with disabilities.

We work continuously to improve the accessibility of this website in accordance with the Web Content Accessibility Guidelines (WCAG).

If you experience any difficulty accessing content, please contact our client care team and we will provide the information in an accessible format.`,
    contentEs: `La Maison {{SITENAME}} esta comprometida con hacer sus plataformas digitales accesibles para todos los usuarios, incluidas las personas con discapacidad.

Trabajamos continuamente para mejorar la accesibilidad de este sitio web de acuerdo con las Pautas de Accesibilidad para el Contenido Web (WCAG).

Si tenes dificultades para acceder al contenido, contacta a nuestro equipo de atencion al cliente y te proporcionaremos la informacion en un formato accesible.`,
  },
]

async function main() {
  const all = [...PAGES, ...EXTRA_PAGES]
  let upserted = 0
  for (const p of all) {
    await db.page.upsert({
      where:  { slug: p.slug },
      update: { title: p.title, titleEs: p.titleEs, content: p.content, contentEs: p.contentEs },
      create: { slug: p.slug, title: p.title, titleEs: p.titleEs, content: p.content, contentEs: p.contentEs },
    })
    process.stdout.write('.')
    upserted++
  }
  console.log(`\nPages upserted: ${upserted} (${PAGES.length} original + ${EXTRA_PAGES.length} footer)`)
}

main().catch(e => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
