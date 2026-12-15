# Constitución del Proyecto `eshi`

Reglas arquitectónicas, de seguridad y de producto que **todo** `spec.md` y `plan.md` debe respetar.

## 1. Stack y Estructura Canónica
- **Framework**: Next.js 15 (App Router) con TypeScript.
- **Páginas públicas**: viven bajo `src/app/[lang]/...` (soporte obligatorio de los locales configurados en `src/i18n/config.ts`: `en`, `es`, `fr`, `it`).
- **Panel administrativo**: vive bajo `src/app/admin/...` y APIs bajo `src/app/api/admin/...`.
- **APIs**: viven bajo `src/app/api/...` (web, webhooks, cron y `/api/mobile/...`).
- **Base de datos**: PostgreSQL vía Prisma ORM (`prisma/schema.prisma`). Ninguna tabla o columna se asume sin estar declarada en `schema.prisma`.
- **Estado de cliente**: Zustand (`src/store/`) para carrito y estado de UI.

## 2. Reglas de Datos y Prisma
- Todo cambio de esquema se define primero en `prisma/schema.prisma` y se aplica con `npm run db:push` o migraciones.
- Las consultas de lectura públicas que renderizan páginas SSR deben tolerar fallos transitorios usando `safeQuery` (`src/lib/db.ts`) cuando corresponda, evitando caídas completas de la home.
- Los textos editables orientados al usuario final en BD deben contemplar versión en inglés y español (`*En` / `*Es` o `SiteContent` / `Page` / `Category` / `Product`).

## 3. Validación, Seguridad y Secretos
- Toda entrada en Route Handlers (`POST`, `PUT`, `PATCH`) debe validarse con **Zod** antes de tocar la base de datos.
- Las rutas `/admin` y `/api/admin/*` requieren sesión autenticada con `isAdmin === true`.
- Las rutas de cuenta (`/account`, `/api/account/*`, `/api/orders`) requieren usuario autenticado y verificación de propiedad del recurso (`userId`).
- Los webhooks (`/api/webhooks/mercadopago`, `/api/webhooks/stripe`) deben validar firma/origen y ser idempotentes frente a reintentos.
- Prohibido hardcodear secretos o exponer variables privadas en componentes cliente (`NEXT_PUBLIC_*` solo para claves públicas).

## 4. Pagos, Órdenes y Precios
- Los montos finales (`subtotal`, `shipping`, `total`) se calculan/verifican siempre en el servidor a partir de los precios reales en BD, nunca confiando en el total enviado por el cliente.
- Toda transición de estado de orden (`OrderStatus`) y etapa de envío (`DeliveryStage`) debe registrarse en `OrderStatusEvent` / `OrderStageEvent`.

## 5. Media e Imágenes
- Las URLs externas usadas con `next/image` deben estar habilitadas en `next.config.js` (`images.remotePatterns`).
- La carga y reemplazo de media desde `/admin` o avatar usa Cloudinary (`cloudinaryPublicId`) y debe limpiar recursos huérfanos al reemplazar o eliminar.

## 6. Convenciones de Idioma y UX
- Toda nueva vista o texto visible en storefront debe soportar los locales activos (`en`, `es`, `fr`, `it`) vía `pick4` / diccionario.
- Las operaciones destructivas en UI o scripts deben pedir confirmación explícita.
