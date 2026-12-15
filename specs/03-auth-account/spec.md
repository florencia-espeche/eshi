# Baseline Spec: Autenticación y Cuenta de Usuario (`03-auth-account`)

- **Estado**: Baseline (Estado actual del proyecto)
- **Rutas principales**:
  - Auth: `src/app/[lang]/auth/login`, `register`, `verify`, `forgot-password`, `reset-password`, `error`
  - Cuenta: `src/app/[lang]/account/page.tsx`, `profile`, `addresses`, `orders`, `wishlist`, `reviews`
  - Eliminación: `src/app/[lang]/delete-account/page.tsx`
- **APIs relacionadas**:
  - `/api/auth/[...nextauth]`, `/api/auth/register`, `/api/auth/verify-email`, `/api/auth/resend-verification`, `/api/auth/check-verified`, `/api/auth/forgot-password`, `/api/auth/reset-password`
  - `/api/account/profile`, `/api/account/avatar`, `/api/account/addresses`, `/api/account/delete`
  - `/api/wishlist`, `/api/reviews`

## 1. Propósito
Proveer registro, inicio de sesión (credenciales y Google OAuth), verificación de email, recuperación de contraseña y gestión de cuenta del comprador.

## 2. Entidades del Dominio (`prisma/schema.prisma`)
- **`User`**: `email`, `password` (hash), `emailVerified`, `image`, `phone`, `isAdmin`.
- **`Account`**, **`Session`**, **`VerificationToken`**, **`PasswordResetToken`**.
- **`Address`**: direcciones de envío (`source`: `"manual"` | `"checkout"`, `isDefault`).
- **`WishlistItem`**: relación única `(userId, productId)`.
- **`Review`**: reseñas de productos (`rating` 1-5, `verified` compra verificada, `approved` moderación admin).

## 3. Reglas de Comportamiento Actual
- NextAuth v5 gestiona sesiones y proveedores (Credentials + Google OAuth).
- Las rutas de cuenta requieren sesión activa y restringen lectura/escritura al `userId` autenticado.
- Solo compras no canceladas ni devueltas (según `DeliveryStageKind`) habilitan reseñas verificadas.
