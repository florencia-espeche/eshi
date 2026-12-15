# ESHI — Full-Stack Luxury E-Commerce

> **Live Demo:** [https://eshi.vercel.app](https://eshi.vercel.app) *(replace with your deployed Vercel URL)*  
> **Repository:** [github.com/florencia-espeche/eshi](https://github.com/florencia-espeche/eshi)

A full-stack luxury fashion e-commerce platform built with **Next.js 15**, **TypeScript**, **PostgreSQL (Prisma)**, **AI-assisted shopping**, and **security-first engineering** (RBAC, cryptographic webhook verification, input validation, and Spec-Driven Development).

---

## AI & Automation

- **RAG-Powered Virtual Assistant (`/api/chat`)**: Built with the **Anthropic SDK** (`@anthropic-ai/sdk`) using streaming Server-Sent Events (SSE). Grounds responses in live database catalog context (`src/lib/rag.ts`) to prevent hallucinations, and includes an automatic circuit-breaker fallback if the AI service is unavailable.
- **Event-Driven Payment & Order Pipelines**: Automated asynchronous order confirmation and stock updates via **Stripe** and **MercadoPago** webhooks, transactional emails via **Resend**, and automated expiration of unpaid pending orders.

---

## Security & AppSec Architecture

Designed with defense-in-depth practices relevant to Application Security:

- **Authentication & Session Security**: **NextAuth v5** (Credentials with `bcryptjs` password hashing + Google OAuth), time-limited email verification and password reset tokens, and HTTPS-enforced cookie configuration (`AUTH_SECURE_COOKIES`).
- **Role-Based Access Control (RBAC)**: Centralized server-side authorization guards (`requireAdmin` / `requireAdminApi`) enforcing `401 Unauthorized` / `403 Forbidden` on `/admin` and `/api/admin/*` endpoints.
- **Webhook Integrity**: Cryptographic signature verification on incoming Stripe events (`stripe.webhooks.constructEvent` with `stripe-signature`) before mutating order or inventory state.
- **Injection & Validation Controls**: Strict request validation with **Zod** and parameterized database queries via **Prisma ORM** (eliminating raw SQL injection vectors).
- **Secret Hygiene & Governance**: Strict separation of public (`NEXT_PUBLIC_*`) vs. server-only credentials, `.env` exclusion from Git, and architectural/security invariants documented in [`specs/constitution.md`](./specs/constitution.md).

---

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS (custom Dior design system) |
| Typography | Cormorant Garamond + Jost (via Google Fonts) |
| Auth | NextAuth v5 (Credentials + Google OAuth) |
| Database | PostgreSQL via Prisma ORM |
| Payments | MercadoPago (Checkout Pro) |
| Email | Resend |
| State | Zustand (cart + UI state) |
| Validation | Zod |

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                        # Homepage
│   ├── layout.tsx                      # Root layout (fonts, providers)
│   ├── globals.css                     # Design system + animations
│   ├── auth/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── account/
│   │   ├── page.tsx                    # Account dashboard
│   │   └── orders/
│   │       ├── page.tsx                # Orders list
│   │       └── [id]/page.tsx           # Order detail
│   ├── cart/page.tsx                   # Full cart page
│   ├── checkout/
│   │   ├── page.tsx                    # Checkout (protected)
│   │   ├── success/page.tsx            # Post-payment success
│   │   └── failure/page.tsx            # Payment failed
│   ├── collections/
│   │   └── [gender]/page.tsx           # Women / Men / Kids
│   ├── product/
│   │   └── [slug]/page.tsx             # Product detail
│   └── api/
│       ├── auth/
│       │   ├── [...nextauth]/route.ts  # NextAuth handler
│       │   └── register/route.ts       # User registration
│       ├── orders/route.ts             # Create order + MP preference
│       ├── products/route.ts           # Products query API
│       └── webhooks/
│           └── mercadopago/route.ts    # MP payment webhook
├── auth.ts                             # NextAuth v5 config
├── middleware.ts                       # Route protection
├── components/
│   ├── layout/
│   │   ├── Header.tsx                  # Sticky header + mega menu
│   │   ├── Footer.tsx
│   │   └── AnnouncementBar.tsx
│   ├── cart/
│   │   ├── CartDrawer.tsx              # Slide-in cart
│   │   └── CheckoutClient.tsx          # Multi-step checkout
│   ├── product/
│   │   └── AddToCartButton.tsx
│   ├── auth/
│   │   ├── LoginForm.tsx
│   │   └── RegisterForm.tsx
│   └── ui/
│       └── Toaster.tsx
├── lib/
│   ├── prisma.ts                       # Prisma singleton
│   ├── email.ts                        # Resend helpers
│   ├── mercadopago.ts                  # MP preference creator
│   └── utils.ts                        # cn, formatPrice, etc.
├── store/
│   └── cart.ts                         # Zustand cart store
└── types/                              # Shared TypeScript types
prisma/
├── schema.prisma                       # Full data model
└── seed.ts                             # 12 sample products
```

---

## Quick Start

### 1. Prerequisites

- Node.js 20+
- PostgreSQL 15+ (local or cloud — [Neon](https://neon.tech) works great)
- A [MercadoPago developer account](https://developers.mercadopago.com)
- A [Resend account](https://resend.com)

### 2. Clone & install

```bash
git clone <repo-url> eshi
cd eshi
npm install
```

### 3. Environment variables

```bash
cp .env.example .env
```

Fill in `.env`:

```env
# PostgreSQL connection string
DATABASE_URL="postgresql://user:password@localhost:5432/eshi_db"

# NextAuth — generate with: openssl rand -base64 32
AUTH_SECRET="your-secret"

# Google OAuth (optional but recommended)
AUTH_GOOGLE_ID="your-google-client-id"
AUTH_GOOGLE_SECRET="your-google-client-secret"

# MercadoPago
MERCADOPAGO_ACCESS_TOKEN="TEST-xxx"           # from MP dashboard
MERCADOPAGO_PUBLIC_KEY="TEST-xxx"
NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY="TEST-xxx"

# Resend
RESEND_API_KEY="re_xxx"
RESEND_FROM_EMAIL="noreply@yourdomain.com"

# App URL (for MP callbacks)
NEXT_PUBLIC_APP_URL="http://localhost:3001"
```

### 4. Database setup

```bash
# Push schema to database
npm run db:push

# Generate Prisma client
npm run db:generate

# Seed with sample products
npm run db:seed
```

### 5. Run

```bash
npm run dev:next
# → http://localhost:3001
```

---

## MercadoPago Setup

1. Create a developer account at [mercadopago.com.ar/developers](https://developers.mercadopago.com)
2. Create an application → copy **Access Token** and **Public Key** (use `TEST-` keys for development)
3. For webhooks in production, configure the notification URL:
   `https://yourdomain.com/api/webhooks/mercadopago`
4. When testing payments, use [MP test cards](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro/integration-test/test-cards)

---

## Google OAuth Setup (optional)

1. Go to [Google Cloud Console](https://console.cloud.google.com) → APIs & Services → Credentials
2. Create OAuth 2.0 Client ID (Web application)
3. Add authorized redirect URI: `http://localhost:3001/api/auth/callback/google`
4. Copy Client ID and Secret to `.env`

---

## Resend Setup

1. Sign up at [resend.com](https://resend.com)
2. Create an API key
3. Verify your sending domain (or use `onboarding@resend.dev` for testing)
4. Emails sent:
   - **Welcome email** on registration
   - **Order confirmation** when MercadoPago marks payment as `approved`

---

## Typography

Dior uses a proprietary typeface derived from Didot/Bodoni. This project uses:

- **Cormorant Garamond** — for all display headings, product names, editorial text  
  (closest free alternative to Dior's elegant serif)
- **Jost** — for UI labels, navigation, body copy  
  (geometric, clean, similar to the grotesque Dior uses)

Both load via `next/font/google` with `display: swap` for zero layout shift.

---

## Deployment

### Vercel (recommended)

```bash
npm install -g vercel
vercel
```

Set environment variables in the Vercel dashboard.

### MercadoPago webhook in production

Update `NEXT_PUBLIC_APP_URL` to your production domain before deploying so MercadoPago can reach the webhook endpoint.

---

## Database Schema Overview

```
User ──< Order ──< OrderItem >── Product ──< ProductVariant
User ──< Address
User ──< WishlistItem >── Product
Product ──< ProductImage
Product >── Category (tree)
```

---

## Features

### Storefront & Editorial Experience
- ✅ **Bilingual storefront (`en` / `es`)**: Localized routing (`/[lang]/...`) with DB-backed UI copy (`SiteContent`), dynamic static pages (`Page`), and admin-editable footer (`FooterColumn` / `FooterLink`).
- ✅ **Data-driven editorial homepage**: Full-viewport video (`webm`/`mp4`) and image sections (`HomeSection`) configurable from the admin panel.
- ✅ **Infinite category tree & megamenu**: Hierarchical categories (`Category`) with dedicated hero media and 2×2 megamenu media cards.
- ✅ **Catalog, search & product detail**: Collections (`/collections`), smart search (`/search`), product pages (`/product/[slug]`) with color/size variants (`ProductVariant`), image/video galleries, curated related products (`ProductRelation`), and bilingual product accordions.
- ✅ **Multi-currency support**: Live USD / ARS conversion (`/api/ars-rate`, `/api/exchange-rate`).
- ✅ **Institutional & support pages**: About, Contact, Shipping, Size Guide, Stores, Heritage, Sustainability, Careers, Privacy, Terms, Cookies, and Accessibility.

### Cart, Checkout & Payments
- ✅ **Persistent shopping cart**: Slide-in cart drawer and full `/cart` page powered by Zustand.
- ✅ **Multi-step checkout**: Address selection/creation and server-side order calculation.
- ✅ **Dual payment integration**: **MercadoPago** (Checkout Pro + webhook) and **Stripe** (payments + webhook).
- ✅ **Custom delivery tracking**: Admin-defined delivery stages (`DeliveryStage`) with timestamped order timelines (`OrderStatusEvent` & `OrderStageEvent`).
- ✅ **Transactional emails & order lifecycle**: Automated emails via **Resend** and automated pending-order expiration.

### Authentication, Account & Engagement
- ✅ **NextAuth v5**: Credentials + Google OAuth, email verification, forgot/reset password flows, and self-service account deletion.
- ✅ **Customer account portal (`/account`)**: Profile & avatar upload (Cloudinary), address book, order history & tracking, wishlist, and verified-purchase product reviews.
- ✅ **Newsletter & contact**: Subscription/unsubscribe management and contact form persisted to PostgreSQL.

### Admin Dashboard (`/admin`)
- ✅ **Full CMS & store management**: Role-protected (`isAdmin`) CRUD for products, categories, orders, buyers, users, homepage sections, megamenu cards, footer, static pages, site-wide copy, global settings (`SiteSettings`), delivery stages, review moderation, contact inbox, and newsletter subscribers.
- ✅ **Cloudinary media pipeline**: Direct image/video uploads with `cloudinaryPublicId` tracking and automatic cleanup on replacement.

### AI Assistant, Mobile API & Engineering
- ✅ **AI chat assistant**: `/api/chat` powered by Anthropic (`@anthropic-ai/sdk`).
- ✅ **Mobile REST API (`/api/mobile/*`)**: Dedicated endpoints for home, categories, orders, tracking, wishlist, addresses, reviews, newsletter, footer, config, and avatar upload.
- ✅ **PostgreSQL & Prisma ORM**: Relational schema with modular seed scripts (`db:seed`, `db:seed:home`, `db:seed:i18n`, `db:seed:footer`).
- ✅ **Spec-Driven Development (`specs/`)**: Project constitution, templates, and domain baseline specs.
