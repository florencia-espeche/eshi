# Spec-Driven Development (SDD) — `eshi`

Este directorio es la **fuente de verdad funcional y técnica** del proyecto. Toda nueva funcionalidad, refactor o cambio de comportamiento debe partir de una especificación antes de modificar código.

## Estructura

```text
specs/
├── README.md                  # Esta guía
├── constitution.md            # Reglas y principios no negociables del proyecto
├── roadmap.md                 # Backlog priorizado de mejoras SDD
├── _templates/                # Plantillas para nuevas specs o cambios
│   ├── spec.md
│   ├── plan.md
│   └── tasks.md
├── 01-catalog-home/           # Baseline: Home, categorías, productos, búsqueda, i18n
├── 02-cart-checkout/          # Baseline: Carrito, órdenes, MercadoPago, Stripe, delivery
├── 03-auth-account/           # Baseline: Auth, perfil, direcciones, wishlist, reseñas
└── 04-admin-media-api/        # Baseline: Panel /admin, Cloudinary, API mobile, chat/cron
```

## Flujo para cualquier cambio nuevo

1. **Crear carpeta del cambio** con el generador:
   ```bash
   npm run spec:new -- nombre-del-cambio
   ```
   *(Genera automáticamente `specs/<NN>-nombre-del-cambio/` con `spec.md`, `plan.md` y `tasks.md`.)*
2. **Redactar `spec.md`**: qué se necesita, flujos, casos borde, impacto de seguridad (AppSec), i18n (`es`/`en`) y criterios de aceptación.
3. **Redactar `plan.md`**: cómo se implementa respetando `specs/constitution.md` (modelos Prisma, endpoints con Zod + RBAC, componentes y verificación).
4. **Redactar `tasks.md`**: checklist atómico e incremental.
5. **Implementar y verificar**: completar cada tarea, validar todos los criterios de aceptación de `spec.md` y correr:
   ```bash
   npm run spec:check
   ```
6. **Sincronizar el baseline**: si el cambio modifica reglas de un módulo existente, actualizar la spec baseline correspondiente.

> **Automatización para agentes:** [`AGENTS.md`](../AGENTS.md) y [`.agents/skills/sdd-workflow/SKILL.md`](../.agents/skills/sdd-workflow/SKILL.md) instruyen automáticamente a los agentes de código a seguir este flujo en cada tarea.
