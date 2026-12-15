# Spec: Verificación de Firma Criptográfica en Webhook de MercadoPago

- **Estado**: Draft
- **Dominio relacionado**: `02-cart-checkout`
- **Fecha**: 2026-12-15

## 1. Contexto y Objetivo
Actualmente el endpoint `POST /api/webhooks/mercadopago` procesa notificaciones consultando `getPayment(data.id)` sin verificar la autenticidad criptográfica del request (`x-signature` y `x-request-id`), incumpliendo la regla §3 de `specs/constitution.md` (*"Los webhooks deben validar firma/origen y ser idempotentes"*).

Sin verificación de firma, cualquier actor externo puede enviar requests arbitrarios al webhook para forzar llamadas repetidas a la API de MercadoPago y consultas a PostgreSQL (abuso de cuota / DoS lógico) o intentar manipular flujos ante fallos de configuración.

El objetivo es validar la firma HMAC-SHA256 oficial de MercadoPago antes de ejecutar cualquier consulta a la API externa o mutación de base de datos, manteniendo compatibilidad segura en desarrollo local.

## 2. Alcance
### Incluye
- Validación de los headers `x-signature` (`ts=<timestamp>,v1=<hmac>`) y `x-request-id` enviados por MercadoPago.
- Construcción del manifest oficial (`id:<data.id>;request-id:<x-request-id>;ts:<ts>;`) y verificación con HMAC-SHA256 usando `MERCADOPAGO_WEBHOOK_SECRET` y comparación en tiempo constante (`timingSafeEqual`).
- Rechazo con HTTP `401` ante firma ausente, malformada o inválida cuando el secreto está configurado.
- Tolerancia controlada para entorno de desarrollo local cuando `MERCADOPAGO_WEBHOOK_SECRET` no está definido (con advertencia explícita en logs, igual que el patrón existente en `/api/webhooks/stripe`).
- Validación opcional de ventana temporal (`ts`) para mitigar replay attacks antiguos.
- Pruebas unitarias de la función pura de verificación (firma válida, firma alterada, header faltante, timestamp expirado).

### No incluye (fuera de alcance)
- Cambios en la máquina de estados de órdenes (`applyApprovedPayment`, `nextStatusFromMp`).
- Cambios en `/api/webhooks/stripe` (ya valida `stripe-signature`).
- Cambios en el esquema de base de datos (`prisma/schema.prisma`).

## 3. Requisitos Funcionales y Flujos
1. **Flujo principal (producción con `MERCADOPAGO_WEBHOOK_SECRET` configurado):**
   - Llega `POST /api/webhooks/mercadopago` con `data.id` (en query `?data.id=...` o en body `data.id`), `x-request-id` y `x-signature`.
   - El servidor verifica el formato `ts=...,v1=...`, comprueba que `ts` no exceda la ventana permitida (ej. 5 minutos) y calcula `HMAC-SHA256(secret, manifest)`.
   - Compara el digest con `v1` usando comparación en tiempo constante.
   - Si es válida, continúa con el flujo actual (`getPayment` y actualización de orden).
2. **Flujos alternativos / casos borde:**
   - **Firma faltante o inválida** (con secreto configurado): responde `401 Unauthorized` (`{ error: 'Invalid signature' }`) sin llamar a `getPayment()` ni consultar Prisma.
   - **Timestamp vencido** (replay fuera de ventana): responde `401 Unauthorized`.
   - **Body inválido / no JSON**: responde `400 Bad Request`.
   - **Entorno local sin `MERCADOPAGO_WEBHOOK_SECRET` (`NODE_ENV !== 'production'`)**: registra un `console.warn` y permite continuar para pruebas locales; en `NODE_ENV === 'production'` sin secreto configurado, **rechaza** (`500` / fail-closed) para evitar despliegues inseguros.
   - **Notificaciones que no son `type === 'payment'`**: si la firma es válida, responde `200 { ok: true }` sin error.

## 4. Contratos, Seguridad (AppSec) e i18n
- **Entidades afectadas**: Ninguna modificación de esquema; protege mutaciones sobre `Order` y `ProductVariant`.
- **Variable de entorno nueva**: `MERCADOPAGO_WEBHOOK_SECRET` (solo servidor, nunca `NEXT_PUBLIC_*`).
- **Seguridad y permisos**:
  - Comparación en tiempo constante (`crypto.timingSafeEqual`) para evitar timing attacks.
  - Política **fail-closed en producción** si falta `MERCADOPAGO_WEBHOOK_SECRET`.
  - No loguear el secreto ni el digest esperado en respuestas HTTP ni logs.
- **Impacto en i18n (`en`/`es`/`fr`/`it`)**: Ninguno (endpoint máquina-a-máquina).

## 5. Criterios de Aceptación
- [ ] Con `MERCADOPAGO_WEBHOOK_SECRET` configurado, un request con `x-signature` válido pasa la verificación y procesa el pago normalmente.
- [ ] Un request sin `x-signature`, con `v1` alterado o con `x-request-id` manipulado devuelve `401` y **no** invoca `getPayment()` ni Prisma.
- [ ] Un request con `ts` fuera de la ventana temporal permitida devuelve `401`.
- [ ] En `NODE_ENV === 'production'`, si falta `MERCADOPAGO_WEBHOOK_SECRET`, el endpoint falla de forma segura (no acepta requests sin firma).
- [ ] Existen tests automatizados que verifican todos los casos anteriores y pasan en local.
