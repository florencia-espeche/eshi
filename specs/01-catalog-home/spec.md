# Baseline Spec: Catálogo, Home e Internacionalización (`01-catalog-home`)

- **Estado**: Baseline (Estado actual del proyecto)
- **Rutas principales**:
  - `src/app/[lang]/page.tsx` (Home)
  - `src/app/[lang]/collections/page.tsx` y `src/app/[lang]/collections/[...slug]/page.tsx`
  - `src/app/[lang]/product/[slug]/page.tsx`
  - `src/app/[lang]/search/page.tsx`
  - Páginas institucionales/estáticas: `about`, `contact`, `shipping`, `privacy`, `terms`, `cookies`, `size-guide`, `stores`, `heritage`, `sustainability`, `careers`, `accessibility`
- **APIs relacionadas**: `/api/products`, `/api/search`, `/api/ars-rate`, `/api/exchange-rate`, `/api/newsletter`, `/api/contact`

## 1. Propósito
Presentar la experiencia editorial y comercial de `eshi` en inglés (`en`) y español (`es`), con contenido configurable desde base de datos.

## 2. Entidades del Dominio (`prisma/schema.prisma`)
- **`HomeSection`**: bloques de la home (`hero`, `gap1..gap6`, `section2..section6`, `quote`, `sectionClose`, `newsletter`) con media (`mediaUrl`, `posterUrl`) y textos bilingües.
- **`Category`**: árbol jerárquico (`parentId` / `children`) con hero media (`heroImage1`, `heroImage2`, `heroVideo1`, `heroVideo2`) y 4 tarjetas de megamenú (`menuCard1..4`).
- **`Product`**, **`ProductImage`** (soporta `url`, `videoUrl`, `color`, `cloudinaryPublicId`), **`ProductVariant`** (`size`, `color`, `sku`, `stock`, `price`), **`ProductRelation`** (productos relacionados).
- **`SiteContent`**, **`Page`**, **`FooterColumn`**, **`FooterLink`**, **`SiteSettings`** (singleton de configuración global, redes y `announcementEnabled`).

## 3. Reglas de Comportamiento Actual
- El contenido de home, categorías, productos, páginas estáticas, textos de UI (`SiteContent`) y footer proviene de PostgreSQL vía Prisma.
- Las lecturas SSR utilizan `safeQuery` para degradar con valores vacíos si la BD no está disponible.
- Las imágenes externas renderizadas con `next/image` requieren estar autorizadas en `next.config.js` (`images.remotePatterns`).
- Los precios soportan conversión USD/ARS (`/api/ars-rate`, `/api/exchange-rate`).
