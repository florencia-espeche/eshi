# Baseline Spec: Carrito, Checkout, Pagos y Delivery (`02-cart-checkout`)

- **Estado**: Baseline (Estado actual del proyecto)
- **Rutas principales**:
  - `src/app/[lang]/cart/page.tsx`
  - `src/app/[lang]/checkout/page.tsx`
  - `src/app/[lang]/checkout/success/page.tsx`, `failure/page.tsx`, `pending/page.tsx`
- **APIs relacionadas**:
  - `/api/orders`
  - `/api/webhooks/mercadopago`, `/api/webhooks/stripe`
  - `/api/cron/expire-pending-orders`

## 1. Propósito
Gestionar el carrito del usuario, la creación de órdenes, el cobro mediante MercadoPago o Stripe, y el seguimiento de estado y etapas de envío.

## 2. Entidades del Dominio (`prisma/schema.prisma`)
- **`Order`**: `status` (`PENDING`, `PAID`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`, `REFUNDED`), `subtotal`, `shipping`, `total`, `currency`, `displayTotal`, `mpPaymentId`, `mpStatus`, `emailSentAt`, `deliveryStageId`.
- **`OrderItem`**: referencia a `Product` y opcionalmente `ProductVariant`, con `quantity` y `price` congelado al momento de la compra.
- **`OrderStatusEvent`**: historial cronológico de cambios de `OrderStatus`.
- **`DeliveryStage`** (`NORMAL`, `DELIVERED`, `CANCELLED`, `RETURNED`) y **`OrderStageEvent`**: etapas personalizadas desde `/admin/delivery` con registro de fecha/hora por pedido.

## 3. Reglas de Comportamiento Actual
- El carrito se persiste en cliente con Zustand (`src/store/`).
- El checkout crea la orden en servidor y genera la preferencia/sesión de pago (MercadoPago / Stripe).
- Los webhooks actualizan el estado de la orden al confirmarse o rechazarse el pago y disparan emails de confirmación (Resend).
- Existe un endpoint cron (`/api/cron/expire-pending-orders`) para expirar órdenes pendientes.
