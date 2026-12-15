# Spec-Driven Development (SDD) — `eshi`

Este directorio es la **fuente de verdad funcional y técnica** del proyecto. Toda nueva funcionalidad, refactor o cambio de comportamiento debe partir de una especificación antes de modificar código.

## Estructura

```text
specs/
├── README.md                  # Esta guía
├── constitution.md            # Reglas y principios no negociables del proyecto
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

1. **Crear carpeta del cambio** (ej. `specs/05-nombre-del-cambio/`).
2. **Redactar `spec.md`** usando `specs/_templates/spec.md`: qué se necesita, flujos, casos borde y criterios de aceptación (sin detalles de implementación).
3. **Redactar `plan.md`** usando `specs/_templates/plan.md`: cómo se implementa respetando `specs/constitution.md` (modelos Prisma, endpoints, componentes, migraciones).
4. **Redactar `tasks.md`** usando `specs/_templates/tasks.md`: checklist atómico e incremental.
5. **Implementar y verificar**: completar cada tarea y comprobar que se cumplen todos los criterios de aceptación del `spec.md`.
6. **Sincronizar el baseline**: si el cambio modifica reglas de un módulo existente, actualizar la spec baseline correspondiente.
