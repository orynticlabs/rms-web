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

## Two backends coexist right now — check this table before touching any admin screen

`restaurant-cafe-backend` (NestJS, `../rms-server`) is being built out as this app's real backend,
one admin screen at a time (see the plan file's "Module 01"/"Module 02" stages onward) — but most
of the app still runs on this repo's own Next.js API routes + local Postgres
(`restaurant_cafe_management_os` schema, described below). **Check which backend a screen is on
before changing it** — the two have completely different data models (this repo's single shared
DB + RLS-by-`tenant_id` vs. the new backend's one physical database per tenant + Tenant/Outlet/
User/RBAC) and are not interchangeable.

**Port gotcha, bit us once, check first if `localhost:3002` shows raw JSON instead of the app**:
this app's dev server must be on `3002` and rms-server's on `3010` — if `rms-server/.env`'s `PORT`
ever gets set to `3002` by mistake, the backend can end up claiming the frontend's port, and a
browser hitting `http://localhost:3002/` gets the backend's bare `{"success":false,"error":
{"code":"NOT_FOUND",...}}` 404 envelope instead of the Next.js app (which would otherwise redirect
`/` → `/admin` via `proxy.ts`, this version of Next.js's renamed `middleware.ts`). Fix: confirm
`rms-server/.env` has `PORT=3010`, kill whatever's actually bound to 3002 (`lsof -i :3002
-sTCP:LISTEN`), restart this app's `npm run dev`, and check for a *stale* Next dev process left
over from an old port — `lsof -p <pid> -a -i -sTCP:LISTEN -P` on the real PID, not just trusting
that its current `package.json` `-p` flag reflects what it was actually started with.

**"Please sign in" on every New Backend screen, even though the real (cookie) login works fine**:
`orycms/lib/backend-api.ts`'s Bearer-JWT session used to be page-lifetime in-memory ONLY for a
plain browser tab (by design, back when only POS/Billing used this client) — any reload, typed
URL, or new tab wiped it, forcing a fresh login every time. Now that a dozen+ screens depend on
it surviving normal navigation, the refresh token persists to `localStorage`
(`restro-desktop-refresh-token`) for a plain browser tab, same as the Electron bridge persists it
to disk — `getStoredRefreshToken`/`storeRefreshToken`/`clearStoredRefreshToken`. If this
regresses, check those three functions haven't reverted to the old memory-only variable. A user
who was already mid-session before this fix shipped needs exactly one more fresh login (through
the real `/admin/login` form, not a direct URL) to get a refresh token actually written to
localStorage — after that it survives for the refresh token's full 60-day TTL.

**Same "Please sign in" persisted even in the Electron app** (where the bridge, not
localStorage, is responsible) — root cause: `electron/main.ts`'s `restro-desktop:get-token`/
`set-token` IPC handlers used to silently no-op (return null/false, no error anywhere) whenever
`safeStorage.isEncryptionAvailable()` was false — an unsigned dev build, no unlocked Keychain/
credential vault, a Linux box with no keyring daemon. The token genuinely never reached disk, so
every relaunch needed a fresh login that never actually stuck. Fixed by falling back to a
plain-text file (prefixed `RESTRO1:` so `get-token` can tell it apart from an encrypted one) when
encryption isn't available — strictly worse security than encrypted storage, but still
local-disk-only, and it means the session can no longer silently fail to persist at all.

### Migration checklist — update this, not just memory, every time a screen moves

**Frontend/backend architecture audit (2026-12-13)** — full audit of all 42 admin screens (17 New
Backend, 25 Classic) for backend logic leaking into rms-web. Findings: no direct DB/Prisma access
in any New Backend screen, no duplicated pricing/tax/stock math (all confirmed server-authoritative
earlier this session), no mock data in New Backend screens. **Two real findings, both fixed**:
`/admin/insights` was reducing raw `listBills()` output into sales/AOV/top-items in the browser,
and `/admin/guests` was grouping raw `listOrders()` into customer segments (regulars/new/lapsed)
in the browser — both are real business decisions, not presentation. Moved to
`BillingService#getSummary` (`GET /outlets/:id/reports/summary?range=`) and
`OrdersService#listCustomers` (`GET /outlets/:id/customers`) respectively; the frontend now only
renders server-computed results. Verified live against hand-calculated expectations (₹1000 sales,
2 orders, ₹500 AOV, correct segment assignment) matching exactly. Classic screens (25) are
unaudited for this concern on purpose — they're pre-migration by design, already tracked below,
not a surprise finding.

**On the new backend (rms-server), verified live:**
- [x] `/admin/pos` — Order-taking (Catalog/Orders, Module 02)
- [x] `/admin/billing` — GST billing, payments, discount entry (Module 02)
- [x] `/admin/kds` — Kitchen Display, incl. station config + product routing (Module 02 Phase 3)
- [x] `/admin/floor` — Floor Plan, incl. floor/area/table creation + transfer/merge/split (Module 01)
- [x] `/admin/payments` — Cashier shift open/close, per-payment refunds
- [x] `/admin/order-queue` — Orders (status progression, cancel, void item with reason)
- [x] `/admin/catalog` — Menu Items + Categories + Modifiers & Combos (one screen, one backend module)
- [x] `/admin/guests` — Customers, derived from Order customerName/customerPhone (same approach
      as the old schema's analytics.ts — no dedicated Customer model here either)
- [x] `/admin/insights` — Overview + Reports combined (sales/orders/AOV/top items from paid Bills,
      Today/7D/30D range). Narrower than the old dashboard on purpose: no sales-trend chart, no
      vs-yesterday delta, no kitchen avg-prep-time, no low-stock (inventory doesn't exist here)
- [x] `/admin/outlets-new` — Outlets (create/edit, set default, deactivate/reactivate) — a
      genuinely different multi-outlet concept than the old schema has at all
- [x] `/admin/profile-new` — Profile, deliberately read-only (name/email from the login/refresh
      response's `user` object, via `getCurrentBackendUser()` in backend-api.ts — there's no
      guarded "me" endpoint on this backend: `GET /auth/me` is cookie-only, not reachable from the
      Bearer-JWT client, and no PATCH endpoint to change name/email/password exists yet either).
      Reached via the Topbar user menu, not the sidebar (same as the old `/admin/profile`)
- [x] `/admin/reservations-new` — Reservations. **First List-2 item**: no backend existed for this
      at all — added a real `Reservation` model end to end (rms-server's `prisma/business/
      schema.prisma`, `src/reservations/`, registered in `app.module.ts`), ported from the old
      schema's `reservations` table (same fields/status/source vocabulary, `no_show` not
      `no-show`). No new permission key — every action here is an everyday staff action, same
      tier as order status updates. Discovered and documented a real gotcha while doing this: the
      committed `prisma/business/migrations/*.sql` is stale and NOT what provisions a real tenant
      database — `TenantDatabaseService` replays `prisma/business-tenant-template/01_init.sql` +
      `02_rls.sql` instead, so a schema change needs editing BOTH `schema.prisma` and the template
      SQL files, or it silently never reaches a real tenant. See rms-server's AGENTS.md
- [x] `/admin/stock-new` — Ingredients + Categories + Recipes (combined, one screen, one backend
      module — same reasoning as Catalog). New `IngredientCategory`/`Ingredient`/
      `ProductIngredient`/`StockMovement` models, outlet-scoped, ported from the old schema's
      ingredients/menu_item_ingredients/stock_movements tables. Stock deducts automatically when
      an order is placed and restores on cancel — wired directly into `OrdersService.createOrder`/
      `updateStatus` in the SAME transaction, ported from the old frontend's deductStockWith/
      restockWith. Verified live: placed a real order, watched stock drop by exactly the recipe
      amount, cancelled it, watched it restore exactly — not just CRUD-tested in isolation.
      **Suppliers & POs deliberately NOT included** — the old schema's own `/admin/suppliers` is
      itself frontend-only mock data with no backend at all, so there's nothing real to port yet
- [x] `/admin/staff-new` — Staff + Roles & permissions (combined, one screen). Built on the real
      `User`/`Role`/`Permission`/`RolePermission`/`UserOutletRole` RBAC tables that already lived
      in rms-server's shared auth database (seeded via `scripts/seed-permissions.mjs`) but had no
      invite/assign controller — these aren't per-tenant business-DB tables, so no template SQL
      changes were needed here, just `src/staff/`. New `staff:manage` permission (admin-tier,
      same as `catalog:manage`/`outlets:manage`). Real gotcha hit and fixed: `outlets` has RLS —
      a direct `prisma.outlet.findFirst` with no `withTenant` silently returned null instead of
      the real row (RLS filtering, not a real 404), caught by testing against a live tenant.
      Genuinely more capable than the old schema's real equivalent (`/admin/roles` — NOT the mock
      `/admin/staff`): granular per-permission roles instead of one unenforced flat role string,
      and removal is blocked outright if it would leave an outlet with no Owner at all. Verified
      live: invited a real staff member, confirmed they could actually log in with the password
      set for them, removed them, and confirmed the last-owner safeguard blocks removing the only
      Owner. **Shifts & Attendance deliberately NOT included** — no backend anywhere, old schema's
      own version is mock too, same situation as Suppliers & POs
- [x] `/admin/settings-new` + `/admin/themes-new` + `/admin/site-new` — Business Settings,
      Website Themes, and My Website (three screens, one backend extension). The old schema's
      `business_profile` was one flat tenant-scoped row with no outlet concept; those fields
      (legal name, business email, website, PAN, business type, logo URL) now live directly on
      rms-server's `Outlet` — same reasoning GSTIN/FSSAI/address/phone already use ("a real
      license/address is issued per physical premises"). Added `themeId` and `storefrontSlug`/
      `storefrontStatus` to `Outlet` too, ported from the old schema's `storefront_sites` table,
      now per-outlet. These are shared-auth-database fields (not per-tenant business-DB), applied
      via `prisma db push` + a hand-reconciled migration folder, not `prisma migrate dev`
      (interactive-only, unusable non-interactively here) — **migration history is not perfectly
      in sync as a result; re-run `prisma migrate diff` properly before any production deploy**.
      Theme *content* is unchanged — the same real local `orycms/themes` package library (14 real
      themes) the old `/admin/themes` already uses; this only records which one an outlet picked.
      Verified live: edited and saved real business-identity fields (confirmed via direct API
      read after the UI save), selected a theme and watched it show "Active", and provisioned a
      storefront slug with both the invalid-format and already-taken-by-another-outlet guards
      confirmed working. **The public `/site/<slug>` rendering page is deliberately NOT built**
      — it needs a real no-auth public surface this backend doesn't have yet, same open item as
      "public customer-facing routes" below; this pass is the real, working admin half only, not
      a mock of the public side

**Still old schema (this repo's own Postgres) — backend for these already exists in rms-server
(Catalog/Orders/Floor-plan modules), just needs a new screen, same pattern as the six above:**
- [ ] Kitchen Display (old `/admin/kitchen` — superseded in practice by `/admin/kds`, but still
      real/live; decide later whether to formally retire it)
- [ ] Tables (old `/admin/tables` — superseded in practice by `/admin/floor`, same note)
- [x] QR Ordering (admin side) — generate/regenerate/pause/resume per-table QR codes, now built
      into `/admin/floor`'s table dialog (`TableQrCode`, Module 01). **Real gap found, not yet
      closed**: unlike the old schema (where a QR's token IS the customer's credential —
      `/api/public/table`/`/api/public/orders` resolve it directly, no login), this backend's
      *only* customer-facing surface is `src/frontstore/` (`FrontstoreController`), which requires
      an `x-api-key` (`ApiCredential`) and a raw `tableId` the caller must already know — it never
      reads a `TableQrCode.token` at all. So generated QR codes can be printed and tracked
      (scan count, pause, regenerate) but **scanning one does not yet let a customer order
      anything** — that needs a new public endpoint that resolves a bare token to tenant+table,
      parallel to the old schema's `/api/public/table`. Flagging this rather than overstating
      parity with the old QR Ordering page.
- [x] `/admin/catalog` — Menu Items + Categories + Modifiers & Combos, combined into one screen
      since they're one Catalog module on the backend (categories, products with variants, and
      reusable modifier groups attachable to any product)
- [ ] Integrations
- [ ] Every public customer-facing route (public menu, public ordering) — Catalog/Orders backend
      already exists; these just need a public (no-auth) equivalent of the Frontstore API, see
      `src/frontstore/` for the existing minimal menu-read/order-create surface

**Still old schema — no backend module exists in rms-server at all yet. Moving any of these means
designing and building a real new module first (schema + service + controller + RLS/outlet-scoping,
same shape as `src/floor-plan/` or `src/catalog/`), not just a new screen:**
- [ ] Shifts & Attendance — time-clock in/out has no backend anywhere (old schema's own
      `/admin/shifts` is frontend-only mock data too, same situation as Suppliers & POs)
- [ ] Loyalty, Feedback, Campaigns, WhatsApp — **Planned – Not Started.** No CRM/marketing
      domain exists in rms-server. Explicitly deferred to a later phase per the user's own
      instruction (2026-12-13) — no partial implementation, database tables, APIs, or mock
      screens for these until that phase starts. Priority right now is stabilizing the existing
      migration, not starting new modules
- [ ] Voice announcements, AI features (menu description/ingredients/photo analysis, dashboard
      insights) — these are orthogonal to the tenancy model and could move independently, but
      nothing in rms-server wraps NeevCloud/any LLM provider today

**Known structural gap, not yet addressed, independent of the checklist above**: rms-web's local
accounts and rms-server's tenants are still linked only by an operator typing the same email/
password into two login forms — no real foreign key. Fine for internal verification; needs solving
before any of this is customer-facing.

**Sidebar convention changed 2026-12-13** — the old pattern (keep both the old-schema page and the
new-backend page in the nav, labeled "Classic"/"New Backend") was removed per explicit user
request: it read as confusing duplication once most of the migration was done. `AppSidebar.tsx`'s
`NAV` is now flat again, one link per feature, pointing at whichever page is actually more
complete — almost always the New Backend route now. **The old-schema pages still exist on disk
and still work** (nothing was deleted) — they're just unlinked from the sidebar. One deliberate
exception: **My Website still points at the Classic page (`/admin/site`)**, not `/admin/site-new`,
because the New Backend version only saves a slug — it has no public `/site/<slug>` rendering
route yet, so Classic is still the only one that produces a working public website. If a
customer's real pre-existing data lives only in an old-schema screen that's no longer linked
(e.g. a Classic reservation made before this change), it still exists in the database and the
page itself still renders — it's just not reachable from the nav until someone types the URL
directly.

**When you add a new screen against the new backend** (continuing the one-at-a-time migration):
1. **New route, never replace an old-schema page** — the old pages have real data and no migration
   path onto the new backend's models yet. Add the new route, then **replace** the old sidebar
   entry's `to` with the new route (per the convention above) rather than adding a second entry —
   unless the new page is still missing real capability the old one has (see the My Website
   exception), in which case leave the old entry pointing at the old page instead.
2. **Reuse `orycms/lib/pos-api.ts`**, not `orycms/lib/client-api.ts` — the new backend is
   cross-origin + Bearer JWT (`orycms/lib/backend-api.ts`), not same-origin cookie. Add the new
   domain's types + thin `backendApi()` wrappers there, matching the existing slices' style
   exactly (Outlets/Catalog/Orders/Billing/Payments/Kitchen/Floor-plan).
3. **Reuse the outlet-bootstrap pattern** already written in `app/admin/pos/page.tsx` (`listOutlets()`
   → pick the default, or the first → show a switcher only if there's more than one) rather than
   re-deriving it.
4. **Don't trust this file's Prisma schema field names from memory** — read the real
   `../rms-server/prisma/business/schema.prisma` model and the controller's actual route/body
   shape before wiring a client call. Field names have genuinely diverged from what you'd guess
   (e.g. `OrderItem.productName`, not `.name`; `Order.tableSessionId` has no Prisma relation to
   `TableSession` at all — resolving a table label needs a separate batched lookup, see
   `rms-server/src/kitchen/tickets.service.ts#attachTableLabels` for the pattern).
5. **Verify live against a real throwaway tenant, every time** — `../rms-server/scripts/
   create-admin-user.mjs <email> <password> ["Business" "Owner"]` bootstraps a Tenant+Outlet+User,
   but does **not** provision that tenant's physical business database (`Tenant.businessDatabaseName`
   stays `null`) — any Catalog/Orders/Kitchen/Floor-plan call will 500 until you also call
   `TenantDatabaseService.provisionTenantDatabase()` and set `businessDatabaseName` on the tenant
   yourself (a one-off script, not a documented CLI step today — this is a real gap, not a
   misunderstanding). Run `scripts/seed-permissions.mjs` at least once per database too, or the new
   user has no "Owner" role and every permission-gated write 403s. Clean up afterward: delete the
   tenant (cascades outlet/user/everything in the auth DB) **and** drop the physical business
   database (`DROP DATABASE`, after `pg_terminate_backend`-ing any lingering connection from the
   running server's own Prisma pool) — deleting only the tenant row leaves an orphaned database.
6. **Update the table above and this checklist** in the same change that adds the screen — this
   section exists specifically so the next person (or the next you) doesn't have to re-discover
   the current state of the migration from scratch, the way establishing it the first time took
   three separate investigations in one session.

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

**Corrected 2026-12-15** — this section previously documented an entire plan-tier gating layer
(`orycms/lib/plan-features.ts#storefrontEntitlements`, `orycms/lib/storefront-plan.ts
#applyPlanToStorefront`, a `STOREFRONT_FEATURES`/`PlanFeatureMatrix` table, a theme library "locked
behind your plan" UI, a "Preview on plan" switcher, `AutoConfigDecision`-via-`autoConfig`) that does
**not exist anywhere in this codebase**. Neither file exists; `grep -r applyPlanToStorefront`
repo-wide returns nothing. `orycms/lib/theme-plans.ts`'s own header comment confirms this was
removed along with the Neon/catalog identity layer: **every installed theme is available to every
tenant today, with no plan-tier restriction at all.** If you're reading old context (a plan,
memory, a stale doc) that assumes this gating exists, it doesn't — treat rebuilding it as a new
feature to design and confirm with the user, not a bug to restore.

Engine: `orycms/lib/storefront-config.ts#resolveStorefront(tenantId)`, run on **every** storefront
request, so nothing is ever "published" or stale. It has no settings of its own. It derives the
site from data the tenant already entered, in this precedence (later layers win):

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

That's the whole precedence chain today — there is no 4th, plan-gated layer.

**Theme selection**: the admin **Website Themes** page (`app/admin/themes`, `GET /api/themes`) lists
all 14 installed themes with no lock/plan state — just "your theme" on the one currently selected.
`orycms/lib/theme-plans.ts` is read-only infrastructure left over from the removed OryCMS Theme Hub
integration and currently has nothing to read (no plan assignment rows exist to show).

Every step records an `AutoConfigDecision` (brand/hours/menu overlays actually applied — not plan
decisions), which the owner sees on `/admin/site`.

**Endpoints:** `GET /api/site` (session) returns `{ site, eligible, businessName, theme, nextSlug,
decisions }` — no `autoConfig`/`planName`/`entitlements` wrapper. `GET /api/public/storefront/<slug>`
(public) returns `{ themeId, pages, orderUrl, config }` — no `features`/`planName`/`decisions`.

**Table QR codes:** print `/menu/<tenantId>?table=<label>` (label `^[A-Za-z0-9][A-Za-z0-9 -]{0,19}$`).
This opens checkout locked to dine-in at that table, and the order stores `orders.table_label`
(`scripts/migrations/006_order_table_label.sql`). There is no plan re-check on this path today —
see the correction note above.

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

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
