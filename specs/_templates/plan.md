# Plan Técnico: [Nombre de la funcionalidad / cambio]

- **Spec**: `./spec.md`
- **Alineación con `specs/constitution.md`**: Verificada (detallar excepciones si existen)

## 1. Cambios en Base de Datos (`prisma/schema.prisma`)
- Modelos / campos nuevos o modificados (o "Sin cambios de esquema").

## 2. Backend / APIs (`src/app/api/...`)
- Endpoints nuevos o modificados, esquema Zod de entrada, guardias de autorización (`auth()`, `requireAdminApi()`) y respuestas.

## 3. Frontend / UI (`src/app/...`, `src/components/...`)
- Páginas, componentes, estado (Zustand) y claves i18n (`es` / `en`).

## 4. Revisión de Seguridad (AppSec)
- Validación de entrada, control de acceso (IDOR / RBAC), manejo de errores sin filtrar datos internos.

## 5. Estrategia de Verificación
- Casos de prueba manuales o automatizados mapeados a cada criterio de aceptación de `spec.md`.
