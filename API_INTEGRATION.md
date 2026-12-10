# Server integration: catalog & OryCMS (orynticlabs-web)

What this app needs, in terms of APIs/env vars/webhooks, to run as a real deployed service
alongside `../catalog` and `../orynticlabs-web`. Sections marked **✅ built** exist today;
everything else is a spec to implement when it's actually needed — per `AGENTS.md` "Build
order", design the UI/UX for whatever screen needs it before building the backend piece below.

An agent picking up backend work on this app should read this file (linked from `AGENTS.md`)
and implement the relevant section itself, matching the exact patterns and payload shapes
named here — these mirror code that already exists in `../catalog` and `../orynticlabs-web`,
so don't invent a different shape or a different shared secret.

## ✅ Built: shared database, no HTTP call needed

This app, `../catalog` and `../orynticlabs-web` all read/write the **same** Neon Postgres DB
(`DATABASE_URL`, schema owned by `../orynticlabs-web/prisma/schema.prisma`). Anything that's
just *data* (a user's identity, their plan, their onboarding answers) is read with a direct
query — see `orycms/lib/db.ts` — never by calling another app's API. APIs between these apps
are only for things that need to *happen* somewhere else at a specific moment (send an email,
generate a PDF, notify a dashboard) — see the webhook section below for that distinction.

## ✅ Built: login against the catalog identity

- `orycms/lib/db.ts`, `orycms/lib/session.ts`, `app/api/auth/{login,logout,me}/route.ts`
- Signs in with `catalog_users` (the same account used on the catalog site), sessions tracked in
  the shared `catalog_sessions` table under this app's own cookie (`restro_session`).
- Login additionally requires an active `catalog_user_products` row for
  `restaurant-cafe-management-os` — see `AGENTS.md` "Plan-wise feature gating".

## Required env vars when deployed

| Variable | Status | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | ✅ set (`.env.local`) | Shared Neon connection. |
| `CATALOG_APP_URL` | **to add** | Base URL of the catalog site. Used for links back to it — password reset (below) and "manage billing" links. |
| `CATALOG_WEBHOOK_SECRET` | **to add** | The *same* shared secret `../catalog` and `../orynticlabs-web` already use (`x-catalog-webhook-secret` header) for server-to-server calls. Copy the existing value — never generate a new one, since catalog/orynticlabs-web verify against theirs. |
| `RESTRO_CAFE_OS_BASE_URL` | **to add** | This app's own public base URL, so catalog can call back into the webhook below. Naming mirrors `ORYCMS_BASE_URL` (orynticlabs-web's equivalent). |
| `ORYCMS_BASE_URL` | not needed yet | Only if this app ever needs to directly call an orynticlabs-web API instead of reading the shared DB. No known use yet — don't add until something actually needs it. |

## To build: webhook receiver — catalog → this app

Mirrors the existing pattern in `../orynticlabs-web/app/api/orycms/catalog-purchases/route.ts`
(catalog calls that on every purchase/renewal so OryCMS can generate an invoice and email a
receipt) and `../catalog/src/app/api/checkout/{webhook,subscribe/verify}/route.ts` (the callers).

- **New endpoint:** `POST /api/webhooks/catalog-purchase`
- **Auth:** header `x-catalog-webhook-secret` must equal `CATALOG_WEBHOOK_SECRET`. Reject with
  `401` otherwise — copy the exact check from `../orynticlabs-web/app/api/orycms/catalog-purchases/route.ts`
  (`NOT_CONFIGURED` 503 if the secret isn't set on this server, `UNAUTHORIZED` 401 if it doesn't match).
- **Caller to add:** `../catalog`'s checkout routes should `POST` here too (in addition to their
  existing call to orynticlabs-web) whenever `productSlug === "restaurant-cafe-management-os"`,
  using `RESTRO_CAFE_OS_BASE_URL`.
- **Payload:** reuse the same body catalog already sends to orynticlabs-web — `userId`,
  `customerName`, `customerEmail`, `productSlug`, `planName`, `billingCycle`,
  `razorpaySubscriptionId`, etc. Don't invent a different shape for this product.
- **What to do with it:** access control doesn't need this — entitlement is already checked
  live against `catalog_user_products` on every login. This is a hook for *provisioning*: on
  first purchase, seed a default outlet/menu record from `catalog_onboarding_requests` (below),
  or send this app's own "your dashboard is ready" email (separate from catalog's purchase
  receipt). Keep it best-effort: a failure here must never be visible to the customer or affect
  catalog's checkout, which has already completed by the time this fires — same note as every
  existing caller of this pattern.

## ✅ Built (partial): reading onboarding data (`catalog_onboarding_requests`)

When a customer completes the catalog setup wizard for this product, catalog writes plain
columns (`business_name`, `business_logo`, `contact_phone`, `address_line1/2`, `city`, `state`,
`pincode`, ...) plus `site_design`/`software_config`/`setup_data` (JSON) to
`catalog_onboarding_requests`, keyed by `(user_id, product_slug)` — see
`../orynticlabs-web/prisma/schema.prisma`. Read with a **direct query** (shared DB, no API call).

- **Business profile fields (done):** `orycms/lib/db.ts#getOnboardingProfile` reads the plain
  columns; `orycms/lib/business-profile.ts#getBusinessProfile` merges them under this product's
  own local `business_profile` row (local edits win, catalog data fills in what's still empty).
  `business_logo` has no local equivalent and is always read live from here. Powers the Settings
  page's Business Profile card.
- **Theme content (done):** `site_design` itself is only a summary (`themeId`, `themeName`,
  `themesOffered`, ...) — the actual customer-edited theme content (colors, copy, sections) is
  in the Theme Hub tables `catalog_storefronts` / `catalog_storefront_publications` /
  `catalog_storefront_drafts` (shared Neon DB, same source `orynticlabs-web`'s own theme editor
  writes to). `orycms/lib/db.ts#getStorefrontTheme` reads those directly (published config if
  live, else the latest draft — self-service customers generally don't separately "publish").
  `orycms/lib/storefront.ts` + `app/api/site/provision` resolve that theme against the installed
  packages (`orycms/theme-packages/food-hospitality/*`) and generate the tenant's dedicated URL;
  `app/site/[slug]` renders it with the real `ThemeRenderer`. Set up from `app/admin/site`
  ("My Website").
- **Still to build:** `software_config.domain.subdomain` — a real custom-domain/subdomain per
  tenant (e.g. `cafename.oryntic.io`) instead of the current path-based `/site/<slug>`, which
  needs DNS/reverse-proxy provisioning this app doesn't have yet.

## To build: password reset

`app/admin/login/page.tsx`'s "Forgot password?" step currently shows a static message. Since
the account *is* the catalog account, don't build a second reset system — link out to catalog's
real route instead: `${CATALOG_APP_URL}/forgot-password` (confirmed path: `../catalog/src/app/forgot-password/`).
