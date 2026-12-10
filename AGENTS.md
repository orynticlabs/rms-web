# Agent instructions: Restaurant & Café Management OS

**Desktop-only now.** This app ships exclusively as an installed Electron desktop app (see
`electron/README.md`) — there is no supported standalone web/browser access path anymore. The
Next.js server and `restaurant-cafe-backend` still exist and still listen on localhost (the
Electron shell spawns and loads them), but "visit the URL in a browser" is not a documented way
to run this product. Don't reintroduce that framing in new docs/UI without checking the plan at
`/Users/tushargupta/.claude/plans/replicated-singing-hopper.md` ("Desktop-only packaging" stage)
first.

The rest of this file (and the "two separate Postgres databases" / shared-Neon-identity section
immediately below) describes an **older architecture, since superseded** by that same plan's
earlier stages — this product no longer talks to a shared Neon DB for identity at all (see
migration `009_local_identity.sql` and the plan's "Stage: Electron ↔ Next.js ↔ NestJS
integration"). Treat the plan file as ground truth over this document until it's rewritten.

This app is a UI shell cloned from OryCMS's admin components (`orycms/`). It is one of several
products sold through the catalog (`../catalog`, `product_slug: "restaurant-cafe-management-os"`).
It talks to **two separate Postgres databases, for two separate things** — see "Database" and
"Per-product schema + RLS" below before touching either:
- The shared Neon DB (`../orynticlabs-web` owns the schema) — identity and entitlement only:
  `catalog_users`, `catalog_sessions`, `catalog_user_products` (plan, `tenant_id`). Login is
  already wired to it (`orycms/lib/session.ts`, `app/api/auth/*`).
- A local Postgres server — this product's own feature data (menu, orders, kitchen, outlets, ...),
  isolated per tenant with Row-Level Security.

See **`API_INTEGRATION.md`** for what's built vs. still to build around catalog/OryCMS server
integration (webhooks, onboarding data, password reset).

## Build order: design UI/UX first, then backend/DB

For every new feature in this app, work in this order — don't start backend/DB work before the UI/UX
for that feature is designed and agreed:

1. **Design the UI/UX first.** Build the screen(s) with the existing `orycms/components/ui` kit and
   mock/static data (the way `app/admin/themes/` and the rest of this app's modules already work —
   see `PlaceholderPage`; the Overview dashboard started on static demo data the same way, before
   `orycms/lib/analytics.ts` replaced it). Get the layout, flows and states (empty,
   loading, error, plan-gated/locked) right before anything is wired to real data.
2. **Only then build the backend and DB.** Once the UI/UX is settled, add the Prisma schema change
   (per "Database" below) and the API routes/server actions that feed it, and swap the mock data for
   real data without changing the UI contract that was already agreed.
3. If the UI design surfaces a data need the current schema can't express, that's a signal to revisit
   the design or the schema together — don't bend the UI to fit an already-written backend; the UI
   comes first.

This keeps schema changes driven by an agreed UI, not the other way around, and avoids building/
migrating tables for a screen that still changes shape.

## Per-product schema + RLS (local Postgres)

This product's own feature tables — once a feature's UI/UX is agreed per "Build order" above —
go in the `restaurant_cafe_management_os` Postgres **schema**, on the **local** Postgres server
(`LOCAL_DATABASE_URL` in `.env.local`), **not** the shared Neon DB. Every future product gets the
same thing: its own schema, named after its `product_slug` with hyphens as underscores, so table
names never collide across products sharing one Postgres server, and a bug in one product's
queries can't leak another's rows.

1. **Every table in that schema needs `tenant_id` + RLS**, no exceptions:
   ```sql
   CREATE TABLE "restaurant_cafe_management_os"."<table>" (
     id ... PRIMARY KEY,
     tenant_id TEXT NOT NULL,  -- catalog_users.id of the owning tenant (see point 3)
     ... feature columns ...
   );
   ALTER TABLE "restaurant_cafe_management_os"."<table>" ENABLE ROW LEVEL SECURITY;
   ALTER TABLE "restaurant_cafe_management_os"."<table>" FORCE ROW LEVEL SECURITY;
   CREATE POLICY tenant_isolation ON "restaurant_cafe_management_os"."<table>"
     USING (tenant_id = public.app_current_tenant_id())
     WITH CHECK (tenant_id = public.app_current_tenant_id());
   ```
   `public.app_current_tenant_id()` and the schema itself are already set up — see
   `scripts/local-schema-setup.sql`. Real examples: `business_profile`
   (`scripts/migrations/001_business_profile.sql`, `orycms/lib/business-profile.ts`,
   `app/api/business-profile/route.ts`), `menu_categories`/`menu_items`/
   `menu_item_ingredients`/`ingredients` (`scripts/migrations/002_menu_and_inventory.sql`,
   `orycms/lib/menu.ts`, `orycms/lib/inventory.ts`, `app/api/menu/*`,
   `app/api/inventory/ingredients/*`), and `orders`/`order_items`
   (`scripts/migrations/005_orders.sql`, `orycms/lib/orders.ts`, `app/api/orders/*`,
   `app/api/public/orders`) — copy one of their shapes for the next table rather than
   re-deriving the pattern from scratch. One exception: `storefront_sites`
   (`scripts/migrations/004_storefront_sites.sql`) deliberately has **no RLS** — it's a public
   slug→tenant_id routing table, which an `app.tenant_id`-scoped policy can't support (see that
   migration's header comment before copying its shape for anything sensitive).

## Live storefront sync + orders

- **Admin edits appear on the storefront automatically, with no manual "publish" or cache step**
  for product data specifically. `app/menu/[tenantId]` reads `menu_items` live on every request
  (behind the 30s Redis cache from "Redis" below, invalidated on every write). The themed
  storefront (`app/site/[slug]`) goes further: it **overwrites** `config.settings.menu` with the
  live, available menu items on every request (`orycms/lib/menu.ts#toThemeMenuItems` — one
  mapping covers all 14 installed themes, since they share one `settings.menu` contract via
  `cafe-hearth/sections/shared.tsx`), replacing whatever static menu content the tenant saved in
  the catalog theme studio. Everything else about the theme (colors, hero copy, gallery,
  testimonials) is untouched — that's genuinely theme/website content, edited in the catalog
  studio, not admin-managed product data, so don't extend this override pattern to other
  sections without a real reason.
- **Orders**: a customer's cart/checkout lives on `app/menu/[tenantId]` (`PublicMenu.tsx`, themed with the tenant's OryCMS brand),
  not inside the themed storefront's own sections — the installed theme sections are
  website-builder content components, not a checkout flow. `app/site/[slug]` instead shows a
  persistent "Order Online" button linking to the live ordering page. Orders POST to
  `app/api/public/orders` (no session — a storefront customer has no account; rate-limited per
  IP) and land immediately in `orycms/lib/orders.ts`'s tables, same DB the admin Orders page
  (`app/admin/orders`) reads.
- **"Real-time" here means "always correct on next read/poll," not push.** The admin Orders page
  polls `GET /api/orders` every 8s (`POLL_MS` in `app/admin/orders/page.tsx`) rather than using
  WebSockets/SSE — genuine push-based real-time is a larger, separate piece of infrastructure
  this app doesn't have; polling was the deliberate scope boundary, not an oversight. If true
  push updates are needed later, that's additive on top of this, not a rewrite.
2. **Query through `withTenant()`** (`orycms/lib/tenant-db.ts`), never a raw pool query against
   this schema. It sets the `app.tenant_id` session value the RLS policies check, scoping every
   query inside it automatically.
3. **`tenant_id` here is `catalog_users.id`** (`SessionUser.id`), a stable value — **not**
   `catalog_user_products.tenant_id` (the `industry:product:plan:user` string from "Plan-wise
   feature gating" below). That string embeds the plan name and changes on every plan
   upgrade/downgrade; using it as the row-scoping key would silently orphan a tenant's existing
   data (RLS would stop matching their old rows) the moment they changed plans.
4. **Queries must run as the `restro_app` role** (`TENANT_DATABASE_URL`), never as the local
   superuser (`LOCAL_DATABASE_URL`). A superuser — and Neon's `neondb_owner`, confirmed by
   testing directly against it — has `BYPASSRLS`, which makes every RLS policy here a silent
   no-op even with `FORCE ROW LEVEL SECURITY` set. `scripts/local-role-setup.mjs` creates/rotates
   that role; only `LOCAL_DATABASE_URL` (DDL: new tables, new policies) should ever use the
   superuser connection.
5. **Why not Neon for this:** Neon stays the identity/entitlement layer shared with
   `../catalog`/`../orynticlabs-web` — see the "Database" section below. This product's own
   feature data is intentionally kept off that shared cluster.

## Storefront auto-configuration

Spec: the Notion "Feature Catalogue — Plans & Dashboards" doc (Website / Storefront rows).
Engine: `orycms/lib/storefront-config.ts#resolveStorefront(tenantId)`, run on **every**
storefront request, so nothing is ever "published" or stale. It has no settings of its own. It
derives the site from data the tenant already entered, in this precedence (later layers win):

1. **Theme package defaults** (`themes/<id>`).
2. **Catalog theme studio content** (`catalog_storefronts`, Neon): colors, hero copy, gallery.
3. **Live business data** (local Postgres) overwrites the matching theme fields:
   | Theme field | Source |
   |---|---|
   | brand name, `logoText` (initials), `logoImage` | `business_profile` name + logo |
   | contact phone / WhatsApp / address | `business_profile` |
   | opening hours | `business_profile.business_hours`, parsed on newline/`;` and the first `": "` |
   | `settings.menu` | available `menu_items` (`toThemeMenuItems`) |
   Empty fields are skipped, so studio content stays until real data exists.
4. **Plan gates, applied last.** Entitlements are in `orycms/lib/plan-features.ts#storefrontEntitlements`.
   The reshaping is in `orycms/lib/storefront-plan.ts#applyPlanToStorefront`, which is pure and has
   only type imports, so you can run it with plain `node file.mts`:
   | | 1: Basic ₹799 | 2: Pro ₹1,499 | 3: Growth ₹2,999 | 4: Custom |
   |---|---|---|---|---|
   | Layout | **one-page**: home only, gallery section removed, opening hours added | multi-page | multi-page | multi-page |
   | Reservations / booking page | removed (page, `reservation-form`, `cta-banner`, hero secondary CTA) | ✓ | ✓ | ✓ |
   | Hours on home + navbar hours/phone strip (`showTopBar`) | off | off | ✓ when hours or phone exist | ✓ when hours or phone exist |
   | Menu items shown (site + `/menu`) | 150 | 500 | 2,000 | no cap |
   | Ordering | takeaway | + dine-in / table QR | + dine-in / table QR | + dine-in / table QR |
   | "Developed by Oryntic Labs" credit | shown | shown | shown | removed |
   The sources are the Notion matrix plus the catalog copy: "one-page landing" on Basic, "multi-section"
   from Pro, "local contact, hours and offers" on Growth. The menu caps come from the doc's limits table.
   On a one-page site, theme links to removed pages scroll to the matching section instead
   (`app/site/[slug]/StorefrontView.tsx`, `SECTION_FOR_PAGE`). Only Hearth-registry navbars render
   `showTopBar`; other themes ignore it.
   **Theme ↔ plan is owned by OryCMS, not this app.** Oryntic Labs assigns themes to plans in the
   OryCMS Theme Hub (`orycms_theme_plans`). The admin **Website Themes** page (`app/admin/themes`,
   `GET /api/themes`, `orycms/lib/theme-plans.ts`, `db.ts#listRestaurantThemePlans`) reads those
   rows live and shows each theme as one of: on your plan, your theme, locked behind the cheapest
   plan that includes it, or not available. It also shows a per-plan filter with counts. It never
   writes assignments. Theme *selection* happens in the catalog studio, which enforces the same
   rows. If a tenant downgrades below their current theme's plan, the site keeps rendering it
   (degrade, don't crash) and the admin page shows a warning.
   The catalog copy promises 40 / 70 / 100 themes per plan, but only 14 are installed today.
   The same admin pages also show **what a website includes on each plan**:
   - `STOREFRONT_FEATURES` in `plan-features.ts` holds the features, worded as the Notion rows.
   - The library page renders them as a matrix (`PlanFeatureMatrix`).
   - The theme detail page has a "Preview on plan" switcher that runs `applyPlanToStorefront`, the
     same function the live site uses.

   Rows backed by `storefrontEntitlements` are derived from it, never restated. Rows with no
   backend yet (reservation log, coupons, feedback, loyalty) carry the doc's values with status
   `soon`. When you build one, change its row to derive from a real entitlement and set it to `live`.
   An inactive or missing entitlement resolves to tier 1: the site still renders, downgraded.

Every step records an `AutoConfigDecision`, which the owner sees on `/admin/site`.

**Endpoints:** `GET /api/site` (session) returns `autoConfig { planName, entitlements, decisions }`.
`GET /api/public/storefront/<slug>` (public) returns `themeId, pages, features, orderUrl, config` and
**deliberately omits** `planName`/`decisions`. Keep it that way.

**Table QR codes:** print `/menu/<tenantId>?table=<label>` (label `^[A-Za-z0-9][A-Za-z0-9 -]{0,19}$`).
On a plan with QR table ordering, this opens checkout locked to dine-in at that table, and the order
stores `orders.table_label` (`scripts/migrations/006_order_table_label.sql`). `POST /api/public/orders`
re-checks the plan and returns 403 `DINE_IN_NOT_AVAILABLE` otherwise.

**Known conflicts (unresolved, product decision needed):**
- The Notion doc names the tiers Starter ₹799 / **Growth ₹1,499 / Pro ₹2,999** / Enterprise. The live
  catalog sells Basic ₹799 / **Pro ₹1,499 / Growth ₹2,999** / Custom. `planTier()` maps by **price,
  using the live catalog names**, because `catalog_user_products.plan_name` stores those. If the plans
  are renamed, migrate the stored `plan_name` values too.
- The catalog's Basic plan copy promises a "basic reservation request log" and "QR order intake where
  configured", but the doc gates both to tier 2+. The code follows the doc. Update one side so they
  match (see "Plan-wise feature gating" rule 1).
- Coupons, loyalty and feedback appear in the doc but have no backend yet, so they are not auto-configured.

## Public menu & sharing

- **`orycms/styles.css` (Tailwind) is imported once, in the root `app/layout.tsx`.** Every route
  needs it. It used to be imported only by `app/admin/layout.tsx`, which left `/menu` and `/site`
  completely unstyled. Don't move it back into a route-group layout.

- **`app/menu/[tenantId]` is themed.** `PublicMenu.tsx` uses the tenant's OryCMS brand via
  `orycms/lib/menu-brand.ts#getMenuBrand`, which is `resolveStorefront` with Hearth as the
  fallback theme, cached 60s.
- **It styles itself only with `themeCssVars()` + `useThemeFonts()`**, exported from
  `ThemeRenderer.tsx`, so it matches the website exactly. Don't hardcode colours there.
- **Unknown tenants get a 404.** That means no entitlement and no business name.
- **Admin "Share menu"** (`orycms/components/menu/MenuShareDialog.tsx`, `GET /api/menu/share`):
  - Shows the QR code and link, with copy, open, WhatsApp, PNG download and a printable A5 poster.
  - QR modules use the brand's dark colour only when it's dark enough to scan.
  - The logo is only embedded in the poster if it's a `data:image/...;base64` URL.
- **Sample data never reaches customers.** Theme packages ship a fictional café, and a studio
  draft starts as a copy of it. `resolveStorefront`:
  - clears every contact/hours/tagline/name value still identical to the package sample
    (`stripSampleDetails`);
  - replaces the sample café name in section copy with the real business name
    (`replaceInSectionText`).

  Compare against the package sample. Don't use "has the tenant saved a draft" as the test.

## Dashboard modules: tables, reservations, kitchen, analytics

**Module status.** Built:
- Overview, Orders, Kitchen Display, Floor Plan, QR Ordering, Reservations
- Menu Items, Ingredients, Customers, Reports
- Website Themes, My Website, Settings

Still `PlaceholderPage` via `app/admin/[...slug]`, in the doc's roadmap order:
- Billing & GST / POS, Payments
- Categories (managed inside Menu Items today), Modifiers & Combos
- Recipes & Costing, Suppliers & POs
- Staff, Shifts, Roles
- Loyalty, Feedback, Campaigns, WhatsApp
- Outlets, Integrations

**Data** (migration `007_tables_and_reservations.sql`):
- `dining_tables` and `reservations`, both with RLS.
- `orders.preparing_at` / `ready_at`, set once by `updateOrderStatus`.

**Table status is derived, not stored** (`orycms/lib/tables.ts`). A table is occupied when it has an
open dine-in order whose `table_label` matches its label (set by that table's QR code). Staff set
only `reserved` / `cleaning`. Renaming a table means reprinting its QR code.

**Reservations:**
- Website bookings go from the theme's `ReservationForm` to `POST /api/public/reservations`
  (rate-limited, plan re-checked, an unknown tenant is refused).
- The form only posts when `resolveStorefront` sets `settings.booking`, which happens only if the
  plan includes reservations. Otherwise it falls back to WhatsApp.
- Website bookings start `new`; staff-added bookings start `confirmed`.
- Assigning a table checks the table belongs to the same tenant, because FK checks bypass RLS.
  Keep that check.

**Analytics** (`orycms/lib/analytics.ts`) are read-only aggregates feeding the Overview, Customers
and Reports pages:
- Day boundaries are **Asia/Kolkata**.
- A "customer" is everyone sharing a phone number on orders. There's no separate table, so it
  can't drift from orders.
- Covers, food cost %, GST and payment-mode figures aren't shown, because nothing captures them
  yet. Don't add them with estimated numbers.

**Plan gates** are in `plan-features.ts#dashboardEntitlements`, from the Notion matrix and limits
table. Server checks go through `requireUser(feature)` in `orycms/lib/api.ts`, which returns 403
`PLAN_REQUIRED`. Pages catch that (`isPlanLocked`) and render `PlanLocked`.
| | Basic | Pro | Growth | Custom |
|---|---|---|---|---|
| Kitchen Display | — (KOT on Orders) | ✓ | ✓ | ✓ |
| Reservations | — | ✓ | ✓ | ✓ |
| Table QR ordering | — (menu QR only) | ✓ | ✓ | ✓ |
| Floor plan | live occupancy only | + reserved/cleaning | ✓ | ✓ |
| Tables | 15 | 40 | 100 | no cap |
| Customer order history | list only | ✓ | ✓ | ✓ |

## Redis (local): rate limiting + read caching

Local Redis (`REDIS_URL` in `.env.local`, default `redis://127.0.0.1:6379`; `brew services start
redis` to run it) — `orycms/lib/redis.ts` is the connection singleton. Two uses only, both
read `orycms/lib/redis.ts`'s header comment before adding a third:

1. **Rate limiting** (`orycms/lib/rate-limit.ts`) — login and GSTIN-verify attempts, INCR +
   PEXPIRE per key. Falls back to the original Postgres implementation
   (`catalog_rate_limits`, shared with `../catalog`) if Redis is unreachable, which itself
   fails open — a Redis outage must never be the reason a real request gets blocked, and must
   never be the reason rate limiting silently stops entirely either.
2. **Public-page read caching** (`orycms/lib/cache.ts`) — the storefront menu
   (`app/menu/[tenantId]`) gets real public traffic, unlike the rest of this app, so its combined
   business-profile + menu-items read is cached for 30s (`publicMenuCacheKey`). **Every write
   that could change it must call `cacheDel(publicMenuCacheKey(tenantId))`** — already wired into
   `orycms/lib/menu.ts` (categories, items, availability) and
   `orycms/lib/business-profile.ts#upsertBusinessProfile`. Adding a new field to that public page
   from a new source needs the same invalidation call added at its write path, or edits will
   appear to "not save" for up to 30s.

Every cache/rate-limit function here fails open on a Redis error (`cacheGet` returns `null` →
caller re-reads Postgres; rate limiting falls back to Postgres, which itself allows on error) —
this app must keep working, just slower, if Redis is down. Never make a read-path `await` on
Redis block or throw if it's unreachable.

## Database: Prisma schema + migrations first (read before any work)

The single source of truth for every table is **`../orynticlabs-web/prisma/schema.prisma`**; migrations
live in **`../orynticlabs-web/prisma/migrations/`**. This app must never define its own schema or run
runtime DDL. This section is about the **shared Neon DB only** (identity/entitlement) — see
"Per-product schema + RLS" above for this product's own feature tables on local Postgres.

1. From `../orynticlabs-web`, run `npx prisma migrate status` before any task that reads or writes data.
   Apply pending migrations with `npm run prisma:migrate`; stop and report failed/unknown migrations.
2. Check drift (read-only): `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma`.
3. Use the exact `model catalog_*` / `model orycms_*` names from `schema.prisma` — don't invent column names.
4. A new table/column follows the same disposable-Neon-branch migration flow described in
   `../catalog/AGENTS.md` and `../orynticlabs-web/AGENTS.md`. Never touch the shared main database directly.

## Plan-wise feature gating

This product is sold in four plans — Basic, Pro, Growth, Custom — and nearly every module (inventory,
multi-outlet, theme count, WhatsApp automation, API access, etc.) is gated by plan, not just priced
differently. When adding or changing a feature, follow this direction:

1. **The marketing copy is the spec.** `../catalog/src/data/products/restaurant-cafe-management-os.ts`
   (`featureCategories[].features[].live` and `pricingPlans[].includedModules`) is the source of truth
   for what each plan includes today. Before gating a feature, check what that file promises for each
   plan and keep the two in sync — if you change what a plan unlocks here, update that file too (and
   vice versa), otherwise sales copy and product behavior diverge.
2. **Centralize the plan → feature map in one place**, e.g. `lib/plan-features.ts`, keyed by plan slug
   (`basic` | `pro` | `growth` | `custom`) and feature id (reuse the `featureCategories[].id` /
   feature `name` slugs from the catalog data so the two stay traceable). Do not scatter
   `if (plan === 'pro')` checks across components — every gate reads this one map.
3. **Mirror the existing plan-scoping pattern**, don't invent a new one. OryCMS already scopes themes
   to plans via `orycms_theme_plans` (`theme_id`, `plan_id` as `<product_slug>:<plan slug>`, e.g.
   `restaurant-cafe-management-os:pro`) — see `../orynticlabs-web/app/api/orycms/themes/[themeId]/route.ts`.
   Use the same `<product_slug>:<plan slug>` id shape for any new plan-scoped row so it joins cleanly
   with that convention.
4. **Resolve the tenant's actual plan server-side**, not from UI state. `catalog_user_products.plan_name`
   (and the derived `tenant_id` — `<industry_slug>:<product_slug>:<plan-slug>:<user_id>`, see
   `../orynticlabs-web/AGENTS.md` "Tenant IDs") is the single, authoritative source for this
   `product_slug`'s plan — read it directly, don't re-derive the plan from `catalog_subscriptions`/
   `catalog_onboarding_requests.software_config` unless `plan_name` is null for a legacy row.
   `orycms/lib/db.ts#getRestaurantEntitlement` already reads this table for the entitlement check
   at login; extend it (or add a sibling query) rather than resolving the plan a second, different way.
5. **Gate in two places, not one.** Hiding a nav item or panel in the UI is not enough — any API route or
   server action backing a gated feature (e.g. recipe/BOM endpoints, multi-outlet transfer endpoints) must
   re-check the tenant's plan server-side. A hidden button is not access control.
6. **Degrade, don't crash, on downgrade.** If a tenant downgrades (e.g. Pro → Basic) with inventory data
   already created, the gated feature should become read-only/hidden, not delete data — data created under
   a higher plan must survive a downgrade in case of a later upgrade.

### Never
- Never hardcode a plan-feature check in more than one place — route everything through the central map.
- Never trust a client-sent plan name/id for access control; always resolve it server-side.
- Never let this app's feature-gating config drift from `../catalog`'s pricing/feature copy without
  updating both.
- Never add a new DB table/column for plan scoping without going through the migration flow above.
