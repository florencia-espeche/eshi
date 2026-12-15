# Baseline Spec: Panel Admin, Media y APIs Auxiliares (`04-admin-media-api`)

- **Estado**: Baseline (Estado actual del proyecto)
- **Rutas principales (`src/app/admin/...`)**:
  - Dashboard (`/admin`), Productos (`/admin/products`), Categorías (`/admin/categories`), Órdenes (`/admin/orders`), Compradores (`/admin/buyers`), Usuarios (`/admin/users`)
  - Contenido y diseño: `homepage`, `menu`, `footer`, `pages`, `site-content`, `settings`
  - Operación: `delivery`, `reviews`, `contact`, `newsletter`
- **APIs relacionadas**:
  - `/api/admin/*` (CRUDs de catálogo, contenido, órdenes, upload a Cloudinary, `test-email`)
  - `/api/mobile/*` (`addresses`, `categories`, `config`, `footer`, `home`, `newsletter`, `orders`, `reviews`, `tracking`, `wishlist`, `account/avatar`)
  - `/api/chat` (integración con `@anthropic-ai/sdk`)

## 1. Propósito
Permitir la administración integral de catálogo, contenido bilingüe, órdenes y media desde `/admin`, además de exponer endpoints para cliente móvil y chat asistente.

## 2. Reglas de Comportamiento Actual
- Todo acceso a `/admin` y `/api/admin/*` exige usuario autenticado con `isAdmin = true`.
- La subida de imágenes/videos usa Cloudinary (`/api/admin/upload`) guardando `cloudinaryPublicId` para poder eliminar activos reemplazados.
- La configuración global (`SiteSettings`), secciones de home (`HomeSection`), textos (`SiteContent`), menú y footer son editables sin redesplegar código.
