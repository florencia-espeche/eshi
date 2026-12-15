# Plan Técnico: [Nombre de la funcionalidad / cambio]

- **Spec**: `./spec.md`
- **Alineación con `specs/constitution.md`**: Verificada (detallar excepciones si existen)

## 1. Cambios en Base de Datos (`prisma/schema.prisma`)
- Modelos / campos nuevos o modificados (o "Sin cambios de esquema").

## 2. Backend / APIs (`src/app/api/...`)
- Endpoints nuevos o modificados, esquema Zod de entrada, autenticación y respuestas.

## 3. Frontend / UI (`src/app/...`, `src/components/...`)
- Páginas, componentes, estado (Zustand) y claves i18n.

## 4. Riesgos y Estrategia de Verificación
- Casos de prueba manuales / automatizados para validar cada criterio de aceptación de `spec.md`.
