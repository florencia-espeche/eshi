# eshi — Multilingual Full-Stack E-Commerce

A full-stack, multilingual online store built with Next.js 15, Prisma and PostgreSQL. It ships with a storefront, customer accounts, card and Mercado Pago payments, an AI shopping assistant and a complete admin panel to run the shop without touching code.

> **Repository:** [github.com/florencia-espeche/eshi](https://github.com/florencia-espeche/eshi)

> ⚠️ **Work in progress.** This project is under active development: features, data model and documentation may change, and some parts are incomplete. There is no public demo yet.

---

## Highlights

- **4 languages** — English, Spanish, French and Italian (`/en`, `/es`, `/fr`, `/it`). Product, category, page and menu text are translatable from the admin.
- **Two payment gateways** — Stripe (cards) and Mercado Pago (Checkout Pro), each with webhooks that keep order status in sync.
- **AI shopping assistant** — a chat widget powered by the Claude API that answers using the live catalog, categories and store pages.
- **WhatsApp button** — floating contact shortcut, number configurable from the admin.
- **Admin panel** — products, categories, mega-menu, home page sections, footer, static pages, site texts, orders, delivery stages, buyers, users, reviews, newsletter and settings.
- **Customer accounts** — sign in with email/password or Google; order history and tracking, wishlist, reviews, addresses, newsletter preference and self-service account deletion.
- **Mobile API** — `/api/mobile/*` endpoints for a companion mobile app (catalog, auth, orders, wishlist, tracking).
- **Transactional email** — order confirmations, admin order alerts, email verification and password reset via Resend.

---

## Screenshots

Captured from a local run (`npm run dev:next`) with the sample seed data. Source images live in [`docs/screenshots`](docs/screenshots).

### Storefront

| Home | Collection |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Collection](docs/screenshots/collection.png) |

| Product detail | Search |
|---|---|
| ![Product detail](docs/screenshots/product.png) | ![Search](docs/screenshots/search.png) |

![Home in Spanish](docs/screenshots/home-es.png)

### WhatsApp and AI chatbot (Spanish)

The floating WhatsApp button opens a chat with the store's number and a pre-filled message in the visitor's language. The chat assistant answers from the live catalog, with prices converted to ARS on the Spanish site.

| WhatsApp button | Chatbot conversation |
|---|---|
| ![WhatsApp button](docs/screenshots/whatsapp-es.png) | ![Chatbot in Spanish](docs/screenshots/chatbot-es.png) |

| WhatsApp (mobile) | Chatbot (mobile) |
|---|---|
| <img src="docs/screenshots/whatsapp-es-mobile.png" width="300" alt="WhatsApp mobile"> | <img src="docs/screenshots/chatbot-es-mobile.png" width="300" alt="Chatbot mobile"> |

### Cart & checkout

| Cart drawer | Cart page |
|---|---|
| ![Cart drawer](docs/screenshots/cart-drawer.png) | ![Cart](docs/screenshots/cart.png) |

![Checkout](docs/screenshots/checkout.png)

### Account

| Sign in | My account |
|---|---|
| ![Sign in](docs/screenshots/login.png) | ![Account](docs/screenshots/account.png) |

| Orders | Wishlist |
|---|---|
| ![Orders](docs/screenshots/account-orders.png) | ![Wishlist](docs/screenshots/wishlist.png) |

### Content pages

| Stores | Size guide | Contact |
|---|---|---|
| ![Stores](docs/screenshots/stores.png) | ![Size guide](docs/screenshots/size-guide.png) | ![Contact](docs/screenshots/contact.png) |

### Mobile

| Home | Menu | Cart |
|---|---|---|
| <img src="docs/screenshots/home-mobile.png" width="260" alt="Home mobile"> | <img src="docs/screenshots/menu-mobile.png" width="260" alt="Menu mobile"> | <img src="docs/screenshots/cart-mobile.png" width="260" alt="Cart mobile"> |

### Admin panel

| Dashboard | Products |
|---|---|
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) | ![Admin products](docs/screenshots/admin-products.png) |

| Orders | Categories |
|---|---|
| ![Admin orders](docs/screenshots/admin-orders.png) | ![Admin categories](docs/screenshots/admin-categories.png) |

| Homepage editor | Users |
|---|---|
| ![Admin homepage](docs/screenshots/admin-homepage.png) | ![Admin users](docs/screenshots/admin-users.png) |

| Settings | Newsletter |
|---|---|
| ![Admin settings](docs/screenshots/admin-settings.png) | ![Admin newsletter](docs/screenshots/admin-newsletter.png) |

---

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router), React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Auth | NextAuth v5 (credentials, Google) + Prisma adapter |
| Database | PostgreSQL via Prisma ORM |
| Payments | Stripe, Mercado Pago |
| AI | Anthropic Claude API (chat assistant) |
| Media | Cloudinary (admin uploads) |
| Email | Resend |
| State | Zustand (cart + UI state) |
| Validation | Zod |
| Hosting | Vercel |

---

## Project Structure

```
src/
├── app/
│   ├── [lang]/                  # Localized storefront (en | es | fr | it)
│   │   ├── page.tsx             # Home (editable sections, hero slider)
│   │   ├── collections/         # Category / collection listings
│   │   ├── product/[slug]/      # Product detail
│   │   ├── search/              # Product search
│   │   ├── cart/  checkout/     # Cart, checkout, success / failure / pending
│   │   ├── account/             # Profile, orders, wishlist, reviews, addresses
│   │   ├── auth/                # Login, register, password reset
│   │   └── about, contact, stores, size-guide, shipping,
│   │       privacy, terms, cookies, ...   # Content pages
│   ├── admin/                   # Admin panel (products, orders, menu, home, ...)
│   └── api/
│       ├── orders/              # Create order + payment session
│       ├── chat/                # AI assistant (streaming)
│       ├── webhooks/            # stripe, mercadopago
│       ├── cron/                # expire-pending-orders
│       ├── admin/               # Admin CRUD + uploads
│       └── mobile/              # Companion mobile app API
├── auth.ts, middleware.ts       # Auth config and route protection
├── components/                  # layout, home, product, cart, account, chat, ui
├── i18n/                        # Locales, dictionaries, translated-field helpers
├── lib/                         # Prisma, Stripe, Mercado Pago, email, FX rate,
│                                # order status/tracking, site content, RAG context
└── store/cart.ts                # Zustand cart store
prisma/
├── schema.prisma                # Data model
└── seed*.ts                     # Sample data and translations
docs/screenshots/                # Images used in this README
```

---

## Quick Start

### 1. Prerequisites

- Node.js 20+
- PostgreSQL 15+ (local, or cloud such as [Neon](https://neon.tech))
- Optional, depending on what you want to try: [Stripe](https://stripe.com) and [Mercado Pago](https://www.mercadopago.com.ar/developers) test accounts, a [Resend](https://resend.com) key, a [Cloudinary](https://cloudinary.com) account and an [Anthropic](https://console.anthropic.com) API key

### 2. Clone and install

```bash
git clone https://github.com/florencia-espeche/eshi.git
cd eshi
npm install
```

### 3. Environment variables

Create a `.env` file at the project root:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/eshi"

# Auth (NextAuth v5) — generate the secret with: openssl rand -base64 32
AUTH_SECRET="your-secret"
AUTH_URL="http://localhost:3000"
AUTH_GOOGLE_ID=""
AUTH_GOOGLE_SECRET=""
ADMIN_EMAIL="you@example.com"

# Stripe (use test keys)
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."

# Mercado Pago (use test credentials)
MERCADOPAGO_ACCESS_TOKEN=""
NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY=""

# Email (Resend)
RESEND_API_KEY=""
AUTH_RESEND_KEY=""
FROM_DOMAIN="yourdomain.com"

# Media uploads (Cloudinary)
CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=""
NEXT_PUBLIC_UPLOAD_PRESET=""

# AI assistant and WhatsApp button
ANTHROPIC_API_KEY=""
WHATSAPP_NUMBER="5491100000000"

# Protects /api/cron/expire-pending-orders (sent as "Authorization: Bearer <value>")
CRON_SECRET=""
```

Only `DATABASE_URL` and `AUTH_SECRET` are needed to browse the store; the rest enable each feature (payments, email, uploads, chat).

> Next.js reads `.env` when the server starts, so restart `npm run dev:next` after changing it. The `prisma/*.ts` seed scripts do not load `.env` on their own: export the variables first, or run them with `npx tsx --env-file=.env prisma/seed.ts`.

### 4. Database setup

```bash
npm run db:push          # create the tables
npm run db:seed          # categories and 12 sample products
npm run db:seed:i18n     # translations, menu labels, pages and site texts
npm run db:seed:home     # home page sections
npm run db:seed:footer   # footer columns and settings
```

To make an existing user an administrator:

```bash
npx tsx --env-file=.env prisma/make-admin.ts you@example.com
```

### 5. Run

```bash
npm run dev:next
# → http://localhost:3000
```

`npm run dev` also starts a Cloudflare tunnel (`cloudflared`), which is useful to receive payment webhooks and to test payment redirects over HTTPS. Admin panel: `/admin`.

---

## Payments

### Stripe

1. Copy your test keys from the [Stripe dashboard](https://dashboard.stripe.com/test/apikeys) into `.env`.
2. Point a webhook to `https://<your-domain>/api/webhooks/stripe` (locally: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`) and copy its signing secret to `STRIPE_WEBHOOK_SECRET`.

### Mercado Pago

1. Create an application at [mercadopago.com.ar/developers](https://www.mercadopago.com.ar/developers) and copy the access token and public key. Use **test credentials** for development: Mercado Pago Argentina uses the `APP_USR-` prefix for both test and production, so check which one you pasted.
2. Set the notification URL to `https://<your-domain>/api/webhooks/mercadopago`.
3. Test with the [official test cards](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro/integration-test/test-cards).

Payment return URLs are built from the request host, so for local payment tests use a tunnel (`npm run dev`) rather than plain `http://localhost`.

### Pending orders

Unpaid orders are released by `/api/cron/expire-pending-orders`. Call it every 5 minutes with `Authorization: Bearer <CRON_SECRET>` (for example from Vercel Cron, which sends that header when `CRON_SECRET` is set, or from an external scheduler). The repository does not include a `vercel.json`, so the schedule must be configured separately.

---

## Google sign-in (optional)

Create an OAuth client in [Google Cloud Console](https://console.cloud.google.com) with this redirect URI: `http://localhost:3000/api/auth/callback/google`. Add the client ID and secret to `.env`. In production, replace `http://localhost:3000` with your domain and set `AUTH_URL` accordingly.

---

## Deployment (Vercel)

1. Import the repository in [Vercel](https://vercel.com) and add every variable from `.env` in **Settings → Environment Variables**. Set `AUTH_URL` to the production URL.
2. Use a PostgreSQL database reachable from the internet and set its `DATABASE_URL`.
3. Create the tables against that database: `npx prisma db push`, then run the seeds above (or restore your own data).
4. Redeploy. Pushes to `main` deploy to production; other branches get preview deployments.
5. Register the Stripe and Mercado Pago webhooks with the production URL.

---

## Data Model Overview

```
User ──< Order ──< OrderItem >── Product ──< ProductVariant
User ──< Address
User ──< WishlistItem >── Product
User ──< Review >── Product
Order ──< OrderStatusEvent / OrderStageEvent (tracking)
Product ──< ProductImage          Product >── Category (tree)
Page · SiteContent · HomeSection · FooterColumn ──< FooterLink · SiteSettings
NewsletterSubscription · ContactMessage
```

Prices are stored in USD and shown in ARS (live exchange rate) on the Spanish site.

---

## Features

**Storefront**
- ✅ Mega-menu navigation, mobile drawer and announcement bar
- ✅ Home page with hero slider and sections editable from the admin
- ✅ Collections, product detail (size/colour variants, stock hints), search
- ✅ Cart drawer and cart page (persisted in the browser)
- ✅ Multi-step checkout with address form
- ✅ Stripe and Mercado Pago payments with webhooks
- ✅ Content pages: about, stores, size guide, shipping, legal, contact form
- ✅ Four languages with per-field translations

**Customers**
- ✅ Email/password and Google sign-in; email verification and password reset
- ✅ Order history, order detail and delivery tracking
- ✅ Wishlist, product reviews, saved addresses, newsletter preference
- ✅ Account deletion

**Operations**
- ✅ Admin panel for catalog, orders, content, menu, footer, users and settings
- ✅ Image and video uploads to Cloudinary
- ✅ Order confirmation and alert emails
- ✅ Newsletter templates and subscriber management
- ✅ Automatic expiry of unpaid orders
- ✅ AI chat assistant and WhatsApp contact button

---

## Roadmap

- [ ] Filters sidebar (price range, colour, size)
- [ ] Pagination / infinite scroll in listings
- [ ] Automated tests
- [ ] Clean up the remaining TypeScript strictness warnings (`typescript.ignoreBuildErrors` is currently on in `next.config.js`)
