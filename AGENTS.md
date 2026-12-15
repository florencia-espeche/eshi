# AGENTS.md — Reglas de Desarrollo Spec-Driven (`eshi`)

Este repositorio sigue **Spec-Driven Development (SDD)**. Todo agente o desarrollador que trabaje en `eshi` debe respetar estas reglas antes de escribir o modificar código.

## 1. Lectura Obligatoria Antes de Cambiar Código
1. Leer [`specs/constitution.md`](./specs/constitution.md) (reglas no negociables de arquitectura, seguridad, Prisma, pagos e i18n).
2. Leer la spec baseline del dominio afectado:
   - [`specs/01-catalog-home/spec.md`](./specs/01-catalog-home/spec.md)
   - [`specs/02-cart-checkout/spec.md`](./specs/02-cart-checkout/spec.md)
   - [`specs/03-auth-account/spec.md`](./specs/03-auth-account/spec.md)
   - [`specs/04-admin-media-api/spec.md`](./specs/04-admin-media-api/spec.md)

## 2. Flujo SDD Obligatorio para Cambios y Nuevas Features
Para cualquier funcionalidad nueva, refactor o cambio de comportamiento (todo lo que no sea un typo trivial):

1. **Crear carpeta de spec**: ejecutar `npm run spec:new -- <slug-feature>` (genera `specs/<NN>-<slug>/` con `spec.md`, `plan.md` y `tasks.md`).
2. **Fase 1 — Especificar (`spec.md`)**: definir objetivo, alcance, flujos, casos borde, impacto de seguridad/AppSec, i18n (`en`/`es`/`fr`/`it`) y criterios de aceptación verificables. **Esperar aprobación del usuario antes de pasar al plan o al código.**
3. **Fase 2 — Planificar (`plan.md`)**: diseñar cambios en `prisma/schema.prisma`, APIs (con Zod + RBAC), UI y plan de verificación, validando cumplimiento contra `specs/constitution.md`.
4. **Fase 3 — Tareas (`tasks.md`)**: dividir en pasos atómicos e incrementales.
5. **Fase 4 — Implementar y Verificar**:
   - Implementar tarea por tarea marcando el progreso en `tasks.md`.
   - Validar cada criterio de aceptación de `spec.md`.
   - Correr `npm run spec:check` (y `npm run build` si corresponde).
   - Actualizar la spec baseline del dominio si el comportamiento base cambió.

Para el procedimiento completo, usar la skill `.agents/skills/sdd-workflow/SKILL.md`.

## 3. Reglas Críticas de Seguridad y Calidad
- Nunca modificar `prisma/schema.prisma` sin reflejarlo en `plan.md`.
- Toda ruta de escritura en `src/app/api/` valida entrada con **Zod** y verifica autorización (`requireAdminApi` para `/api/admin/*`, sesión + `userId` para `/api/account/*` y `/api/orders`).
- Toda interfaz de storefront debe soportar los locales configurados en `src/i18n/config.ts` (`en`, `es`, `fr`, `it`).
- Prohibido commitear `.env`, credenciales o secretos.
