# Roadmap SDD — `eshi`

Backlog priorizado de mejoras de experiencia de comprador y seguridad (AppSec). Cada iniciativa se trabaja de a una siguiendo el ciclo SDD (`npm run spec:new -- <slug>` → `spec.md` → `plan.md` → `tasks.md` → implementación).

## Prioridad Alta (Conversión, Confianza y AppSec)

| # | Slug sugerido | Dominio | Problema que resuelve | Estado |
|---|---|---|---|---|
| 05 | `mp-webhook-signature` | `02-cart-checkout` | Validar firma criptográfica HMAC-SHA256 (`x-signature`) en `/api/webhooks/mercadopago` para cumplir `constitution.md` §3. | En curso (`Draft`) |
| 06 | `catalog-filters-pagination` | `01-catalog-home` | Incluir subcategorías descendientes en colecciones, filtros (talle, color, precio, stock) y paginación en catálogo y búsqueda. | Pendiente |
| 07 | `guest-checkout` | `02-cart-checkout` | Permitir compra sin registro previo (email + dirección + link de seguimiento por token) para reducir abandono. | Pendiente |
| 08 | `order-returns-cancellation` | `02-cart-checkout` / `03-auth-account` | Autoservicio web para cancelar pedidos `PENDING`/`PAID`, solicitar devoluciones dentro del plazo prometido y descargar comprobante. | Pendiente |

## Prioridad Media (UX Avanzada y Calidad)

| # | Slug sugerido | Dominio | Problema que resuelve | Estado |
|---|---|---|---|---|
| 09 | `cart-live-stock-validation` | `02-cart-checkout` | Validar stock y precio real al abrir `CartDrawer` / `/cart` antes de llegar al botón de pago. | Pendiente |
| 10 | `currency-selector` | `01-catalog-home` | Desacoplar selección de moneda (`USD`/`ARS`) del idioma (`en`/`es`/`fr`/`it`). | Pendiente |
| 11 | `coupons-and-shipping` | `02-cart-checkout` | Códigos promocionales y estimación de envío por código postal / país. | Pendiente |
| 12 | `automated-tests-typecheck` | Transversal | Tests automatizados para cálculo de totales, stock, RBAC y webhooks; reactivar chequeos estrictos de TS/ESLint en build. | Pendiente |
