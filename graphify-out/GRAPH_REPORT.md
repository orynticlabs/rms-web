# Graph Report - restro-cafe-os  (2026-10-31)

## Corpus Check
- 210 files · ~100,754 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1634 nodes · 2891 edges · 128 communities (65 shown, 63 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.5)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- index.ts
- build.ts
- page.tsx
- cn
- manifest.json
- manifest.json
- manifest.json
- manifest.json
- manifest.json
- manifest.json
- manifest.json
- manifest.json
- manifest.json
- manifest.json
- manifest.json
- manifest.json
- manifest.json
- Topbar.tsx
- utils.ts
- manifest.json
- compilerOptions
- getSessionUser
- menu.ts
- sidebar.tsx
- page.tsx
- Dashboard.tsx
- devDependencies
- db.ts
- theme.types.ts
- page.tsx
- session.ts
- storefront-config.ts
- theme.fields.ts
- AppShell.tsx
- react
- menubar.tsx
- orders.ts
- instrumentation-node.ts
- ThemeRenderer.tsx
- orycms-dropdown.tsx
- page.tsx
- dependencies
- carousel.tsx
- page.tsx
- form.tsx
- chart.tsx
- Agent instructions: Restaurant & Café Management OS
- page.tsx
- context-menu.tsx
- plan-features.ts
- alert-dialog.tsx
- sheet.tsx
- table.tsx
- index.ts
- Server integration: catalog & OryCMS (orynticlabs-web)
- layout.tsx
- route.ts
- navigation-menu.tsx
- card.tsx
- toggle-group.tsx
- theme.assets.ts
- middleware.ts
- layout.tsx
- class-variance-authority
- clsx
- cmdk
- date-fns
- global.d.ts
- ioredis
- lucide-react
- next
- next.config.ts
- next-env.d.ts
- next-themes
- @radix-ui/react-accordion
- @radix-ui/react-alert-dialog
- @radix-ui/react-aspect-ratio
- @radix-ui/react-avatar
- @radix-ui/react-checkbox
- @radix-ui/react-collapsible
- @radix-ui/react-context-menu
- @radix-ui/react-dialog
- @radix-ui/react-dropdown-menu
- @radix-ui/react-hover-card
- @radix-ui/react-label
- @radix-ui/react-menubar
- @radix-ui/react-navigation-menu
- @radix-ui/react-popover
- @radix-ui/react-progress
- @radix-ui/react-radio-group
- @radix-ui/react-scroll-area
- @radix-ui/react-select
- @radix-ui/react-separator
- @radix-ui/react-slider
- @radix-ui/react-switch
- @radix-ui/react-tabs
- @radix-ui/react-toggle
- @radix-ui/react-toggle-group
- @radix-ui/react-tooltip
- react-day-picker
- react-hook-form
- react-resizable-panels
- recharts
- sanitize-html
- sonner
- tailwind-merge
- tailwindcss
- @tiptap/extension-link
- @tiptap/extension-placeholder
- @tiptap/react
- @tiptap/starter-kit
- tw-animate-css
- vaul
- zod
- postcss.config.mjs
- components
- components
- components
- components
- components
- components
- components
- components
- components
- components

## God Nodes (most connected - your core abstractions)
1. `cn()` - 137 edges
2. `getSessionUser()` - 36 edges
3. `str()` - 25 edges
4. `ThemeSectionProps` - 24 edges
5. `withTenant()` - 23 edges
6. `react` - 19 edges
7. `compilerOptions` - 19 edges
8. `resolveStorefront()` - 17 edges
9. `layoutOf()` - 17 edges
10. `ThemeManifest` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Card()` --calls--> `cn()`  [EXTRACTED]
  app/admin/menu/[itemId]/page.tsx → orycms/lib/utils.ts
- `OrderCard()` --calls--> `cn()`  [EXTRACTED]
  app/admin/orders/page.tsx → orycms/lib/utils.ts
- `Card()` --calls--> `cn()`  [EXTRACTED]
  app/admin/settings/page.tsx → orycms/lib/utils.ts
- `ProvisioningCard()` --calls--> `cn()`  [EXTRACTED]
  app/admin/site/page.tsx → orycms/lib/utils.ts
- `ChecklistRow()` --calls--> `cn()`  [EXTRACTED]
  app/admin/site/page.tsx → orycms/lib/utils.ts

## Import Cycles
- 3-file cycle: `orycms/theme-packages/food-hospitality/forno-napoli/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/forno-napoli/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/masala-junction/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/masala-junction/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/scoop-shop/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/scoop-shop/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/green-bowl/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/green-bowl/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/brunch-club/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/brunch-club/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/daily-grind/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/daily-grind/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/cafe-hearth/index.ts -> orycms/theme-packages/food-hospitality/cafe-hearth/sections/Navbar.tsx -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/cafe-hearth/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/cafe-bloom/index.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/sections/Hero.tsx -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/_studio/build.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/forno-napoli/index.ts -> orycms/theme-packages/food-hospitality/_studio/build.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/_studio/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/forno-napoli/index.ts -> orycms/theme-packages/food-hospitality/_studio/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/forno-napoli/index.ts -> orycms/themes/index.ts -> orycms/themes/server/theme.availability.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/forno-napoli/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/cafe-bloom/index.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/sections/MenuGrid.tsx -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/index.ts`
- 4-file cycle: `orycms/theme-packages/_shared/variant.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/brunch-club/index.ts -> orycms/theme-packages/_shared/variant.ts`
- 4-file cycle: `orycms/theme-packages/_shared/variant.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/restro-noir/index.ts -> orycms/theme-packages/_shared/variant.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/_studio/build.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/masala-junction/index.ts -> orycms/theme-packages/food-hospitality/_studio/build.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/_studio/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/masala-junction/index.ts -> orycms/theme-packages/food-hospitality/_studio/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/masala-junction/index.ts -> orycms/themes/index.ts -> orycms/themes/server/theme.availability.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/masala-junction/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/_studio/build.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/chai-adda/index.ts -> orycms/theme-packages/food-hospitality/_studio/build.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/_studio/build.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/daily-grind/index.ts -> orycms/theme-packages/food-hospitality/_studio/build.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/_studio/build.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/green-bowl/index.ts -> orycms/theme-packages/food-hospitality/_studio/build.ts`

## Communities (128 total, 63 thin omitted)

### Community 0 - "index.ts"
Cohesion: 0.06
Nodes (76): components, config, manifest, ContactFooter(), MenuGrid(), components, config, manifest (+68 more)

### Community 1 - "build.ts"
Cohesion: 0.05
Nodes (59): build(), config, manifest, u(), config, manifest, spec, config (+51 more)

### Community 2 - "page.tsx"
Cohesion: 0.11
Nodes (25): EMPTY, fetchJson(), InventoryPage(), highlights, LoginForm(), Step, CategoriesDialog(), fetchJson() (+17 more)

### Community 3 - "cn"
Cohesion: 0.08
Nodes (31): Breadcrumb, BreadcrumbEllipsis(), BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator(), ButtonProps (+23 more)

### Community 4 - "manifest.json"
Cohesion: 0.05
Nodes (37): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+29 more)

### Community 5 - "manifest.json"
Cohesion: 0.05
Nodes (37): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+29 more)

### Community 6 - "manifest.json"
Cohesion: 0.05
Nodes (37): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+29 more)

### Community 7 - "manifest.json"
Cohesion: 0.05
Nodes (37): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+29 more)

### Community 8 - "manifest.json"
Cohesion: 0.05
Nodes (37): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+29 more)

### Community 9 - "manifest.json"
Cohesion: 0.05
Nodes (37): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+29 more)

### Community 10 - "manifest.json"
Cohesion: 0.05
Nodes (37): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+29 more)

### Community 11 - "manifest.json"
Cohesion: 0.05
Nodes (37): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+29 more)

### Community 12 - "manifest.json"
Cohesion: 0.05
Nodes (36): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+28 more)

### Community 13 - "manifest.json"
Cohesion: 0.05
Nodes (36): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+28 more)

### Community 14 - "manifest.json"
Cohesion: 0.05
Nodes (36): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+28 more)

### Community 15 - "manifest.json"
Cohesion: 0.05
Nodes (36): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+28 more)

### Community 16 - "manifest.json"
Cohesion: 0.05
Nodes (36): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+28 more)

### Community 17 - "Topbar.tsx"
Cohesion: 0.09
Nodes (29): DEMO_NOTIFICATIONS, FILTERS, NotificationBell(), OryCMSNotification, OryCMSNotificationType, timeAgo(), TYPE_META, searchGroups (+21 more)

### Community 18 - "utils.ts"
Cohesion: 0.06
Nodes (24): AccordionContent, AccordionItem, AccordionTrigger, Alert, AlertDescription, AlertTitle, alertVariants, Checkbox (+16 more)

### Community 19 - "manifest.json"
Cohesion: 0.06
Nodes (35): author, category, compatibleProductIds, componentRegistry, description, eligiblePlanIds, id, booking (+27 more)

### Community 20 - "compilerOptions"
Cohesion: 0.06
Nodes (34): app/**/*.ts, app/**/*.tsx, DOM, DOM.Iterable, ES2022, global.d.ts, next.config.ts, next-env.d.ts (+26 more)

### Community 21 - "getSessionUser"
Cohesion: 0.17
Nodes (22): GET(), GET(), PUT(), POST(), DELETE(), PATCH(), RouteCtx, GET() (+14 more)

### Community 22 - "menu.ts"
Cohesion: 0.16
Nodes (25): DELETE(), PATCH(), RouteCtx, DELETE(), GET(), parseInput(), PATCH(), RouteCtx (+17 more)

### Community 23 - "sidebar.tsx"
Cohesion: 0.07
Nodes (27): Sidebar, SidebarContent, SidebarContext, SidebarContextProps, SidebarFooter, SidebarGroup, SidebarGroupAction, SidebarGroupContent (+19 more)

### Community 24 - "page.tsx"
Cohesion: 0.12
Nodes (21): fetchJson(), NEXT_STATUS, OrderCard(), OrdersPage(), STATUS_COLOR, STATUS_LABEL, ModulePlaceholder(), ThemesLibraryPage() (+13 more)

### Community 25 - "Dashboard.tsx"
Cohesion: 0.10
Nodes (19): Card(), Dashboard(), Delta(), ExecMetrics(), Hero(), OrderChannels(), RecentOrdersTable(), SalesChart() (+11 more)

### Community 26 - "devDependencies"
Cohesion: 0.07
Nodes (26): devDependencies, @tailwindcss/postcss, @types/bcryptjs, @types/node, @types/pg, @types/react, @types/react-dom, @types/sanitize-html (+18 more)

### Community 27 - "db.ts"
Cohesion: 0.20
Nodes (19): POST(), GET(), EMPTY_PROFILE, getBusinessProfile(), getLocalProfile(), CatalogUser, getOnboardingProfile(), getOnboardingSubdomain() (+11 more)

### Community 28 - "theme.types.ts"
Cohesion: 0.10
Nodes (21): PAGE_TYPES, SECTION_LABELS, SECTION_TYPES, SUPPORTED_RENDERER, THEME_CATEGORIES, THEME_STATUSES, PlanEligibility, PlanRef (+13 more)

### Community 29 - "page.tsx"
Cohesion: 0.13
Nodes (17): Card(), EMPTY, fetchJson(), MenuItemPage(), Badge(), BadgeProps, badgeVariants, RichTextEditor() (+9 more)

### Community 30 - "session.ts"
Cohesion: 0.22
Nodes (15): POST(), POST(), findCatalogUserByEmail(), getPool(), getRestaurantEntitlement(), updateCatalogUserPassword(), checkRateLimit(), checkRateLimitPostgres() (+7 more)

### Community 31 - "storefront-config.ts"
Cohesion: 0.20
Nodes (15): GET(), RouteCtx, PublicMenuPage(), StorefrontPage(), StorefrontView(), listPublicMenuItems(), toThemeMenuItems(), storefrontEntitlements (+7 more)

### Community 32 - "theme.fields.ts"
Cohesion: 0.17
Nodes (15): CustomerThemeConfig, EditablePropertyDefinition, EditorSelection, FieldError, MockWorkspace, SaveState, ThemeDefaultConfig, collect() (+7 more)

### Community 33 - "AppShell.tsx"
Cohesion: 0.15
Nodes (13): AccountCard(), AppSidebar(), ChildItem, Item, NAV, NavPermission, activity, insights (+5 more)

### Community 34 - "react"
Cohesion: 0.18
Nodes (14): PREVIEW_WIDTH, PreviewDevice, ThemePreviewFrame(), ThemePreviewPane(), ThemeThumbnail(), useCarousel(), useSidebar(), Navbar() (+6 more)

### Community 35 - "menubar.tsx"
Cohesion: 0.12
Nodes (11): Menubar, MenubarCheckboxItem, MenubarContent, MenubarItem, MenubarLabel, MenubarRadioItem, MenubarSeparator, MenubarShortcut() (+3 more)

### Community 36 - "orders.ts"
Cohesion: 0.21
Nodes (11): PATCH(), RouteCtx, POST(), listOrders(), Order, ORDER_STATUSES, OrderItem, OrderStatus (+3 more)

### Community 37 - "instrumentation-node.ts"
Cohesion: 0.16
Nodes (9): checkDb(), DbCheckResult, printBanner(), register(), color(), existingEnv, password, pool (+1 more)

### Community 38 - "ThemeRenderer.tsx"
Cohesion: 0.19
Nodes (10): PLATFORM_CREDIT, PlatformCredit(), accentBackground(), BUTTON_RADIUS, loadedFonts, ThemeRenderer(), useThemeFonts(), FONT_WEIGHTS (+2 more)

### Community 39 - "orycms-dropdown.tsx"
Cohesion: 0.15
Nodes (13): DropdownOption, getSmartDropdownAlignment(), OryCMSDropdown(), OryCMSDropdownCheckboxItem, OryCMSDropdownContent, OryCMSDropdownContentProps, OryCMSDropdownItem, OryCMSDropdownItemDef (+5 more)

### Community 40 - "page.tsx"
Cohesion: 0.19
Nodes (7): BusinessProfileCard(), Card(), EditableKey, editableSlice(), EMPTY_PROFILE, Switch, Textarea

### Community 41 - "dependencies"
Cohesion: 0.15
Nodes (13): bcryptjs, embla-carousel-react, input-otp, dependencies, bcryptjs, embla-carousel-react, input-otp, pg (+5 more)

### Community 42 - "carousel.tsx"
Cohesion: 0.15
Nodes (12): Carousel, CarouselApi, CarouselContent, CarouselContext, CarouselContextProps, CarouselItem, CarouselNext, CarouselOptions (+4 more)

### Community 43 - "page.tsx"
Cohesion: 0.18
Nodes (8): AutoConfigDecision, ChecklistRow(), fetchJson(), ProvisioningCard(), SitePage(), SiteStatus, SOURCE_LABEL, STEPS

### Community 44 - "form.tsx"
Cohesion: 0.17
Nodes (10): FormControl, FormDescription, FormFieldContext, FormFieldContextValue, FormItem, FormItemContext, FormItemContextValue, FormLabel (+2 more)

### Community 45 - "chart.tsx"
Cohesion: 0.18
Nodes (8): ChartConfig, ChartContainer, ChartContext, ChartContextProps, ChartLegendContent, ChartTooltipContent, THEMES, useChart()

### Community 46 - "Agent instructions: Restaurant & Café Management OS"
Cohesion: 0.20
Nodes (9): Agent instructions: Restaurant & Café Management OS, Build order: design UI/UX first, then backend/DB, Database: Prisma schema + migrations first (read before any work), Live storefront sync + orders, Never, Per-product schema + RLS (local Postgres), Plan-wise feature gating, Redis (local): rate limiting + read caching (+1 more)

### Community 47 - "page.tsx"
Cohesion: 0.33
Nodes (7): PublicMenuItem, PublicMenuPayload, BusinessProfile, BusinessProfileWithLogo, cacheGet(), cacheSet(), getRedis()

### Community 48 - "context-menu.tsx"
Cohesion: 0.20
Nodes (9): ContextMenuCheckboxItem, ContextMenuContent, ContextMenuItem, ContextMenuLabel, ContextMenuRadioItem, ContextMenuSeparator, ContextMenuShortcut(), ContextMenuSubContent (+1 more)

### Community 49 - "plan-features.ts"
Cohesion: 0.31
Nodes (8): PlanAndBillingCard(), getPlan(), PLANS, PlanSlug, planSlugFromName(), PlanSummary, planTier, TIER_BY_PLAN_NAME

### Community 50 - "alert-dialog.tsx"
Cohesion: 0.22
Nodes (8): AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter(), AlertDialogHeader(), AlertDialogOverlay, AlertDialogTitle

### Community 51 - "sheet.tsx"
Cohesion: 0.22
Nodes (8): SheetContent, SheetContentProps, SheetDescription, SheetFooter(), SheetHeader(), SheetOverlay, SheetTitle, sheetVariants

### Community 52 - "table.tsx"
Cohesion: 0.22
Nodes (8): Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow

### Community 53 - "index.ts"
Cohesion: 0.36
Nodes (6): useIsMobile(), hasOryCMSClientPermission(), OryCMSSessionProvider(), OryCMSSessionState, OryCMSSessionUser, SessionContext

### Community 54 - "Server integration: catalog & OryCMS (orynticlabs-web)"
Cohesion: 0.25
Nodes (7): ✅ Built: login against the catalog identity, ✅ Built (partial): reading onboarding data (`catalog_onboarding_requests`), ✅ Built: shared database, no HTTP call needed, Required env vars when deployed, Server integration: catalog & OryCMS (orynticlabs-web), To build: password reset, To build: webhook receiver — catalog → this app

### Community 55 - "layout.tsx"
Cohesion: 0.32
Nodes (4): metadata, AdminLoadingGate(), Toaster(), ToasterProps

### Community 56 - "route.ts"
Cohesion: 0.36
Nodes (5): assertConfigured(), GstinStatus, GstinVerification, GstinVerifyError, verifyGstin()

### Community 57 - "navigation-menu.tsx"
Cohesion: 0.25
Nodes (7): NavigationMenu, NavigationMenuContent, NavigationMenuIndicator, NavigationMenuList, NavigationMenuTrigger, navigationMenuTriggerStyle, NavigationMenuViewport

### Community 58 - "card.tsx"
Cohesion: 0.29
Nodes (6): Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle

### Community 59 - "toggle-group.tsx"
Cohesion: 0.33
Nodes (5): ToggleGroup, ToggleGroupContext, ToggleGroupItem, Toggle, toggleVariants

### Community 60 - "theme.assets.ts"
Cohesion: 0.38
Nodes (5): baseOf(), isAllowedAsset(), LIBRARY, MOCK_ASSETS, MockAsset

### Community 61 - "middleware.ts"
Cohesion: 0.60
Nodes (4): config, isAssetOrApiPath(), middleware(), RESERVED_LABELS

## Knowledge Gaps
- **883 isolated node(s):** `EMPTY`, `metadata`, `highlights`, `Step`, `EMPTY` (+878 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **63 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `cn` to `index.ts`, `page.tsx`, `Topbar.tsx`, `utils.ts`, `sidebar.tsx`, `page.tsx`, `Dashboard.tsx`, `page.tsx`, `AppShell.tsx`, `react`, `menubar.tsx`, `orycms-dropdown.tsx`, `page.tsx`, `carousel.tsx`, `page.tsx`, `form.tsx`, `chart.tsx`, `context-menu.tsx`, `alert-dialog.tsx`, `sheet.tsx`, `table.tsx`, `navigation-menu.tsx`, `card.tsx`, `toggle-group.tsx`?**
  _High betweenness centrality (0.252) - this node is a cross-community bridge._
- **Why does `dependencies` connect `dependencies` to `devDependencies`, `react`, `class-variance-authority`, `clsx`, `cmdk`, `date-fns`, `ioredis`, `lucide-react`, `next`, `next-themes`, `@radix-ui/react-accordion`, `@radix-ui/react-alert-dialog`, `@radix-ui/react-aspect-ratio`, `@radix-ui/react-avatar`, `@radix-ui/react-checkbox`, `@radix-ui/react-collapsible`, `@radix-ui/react-context-menu`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-hover-card`, `@radix-ui/react-label`, `@radix-ui/react-menubar`, `@radix-ui/react-navigation-menu`, `@radix-ui/react-popover`, `@radix-ui/react-progress`, `@radix-ui/react-radio-group`, `@radix-ui/react-scroll-area`, `@radix-ui/react-select`, `@radix-ui/react-separator`, `@radix-ui/react-slider`, `@radix-ui/react-switch`, `@radix-ui/react-tabs`, `@radix-ui/react-toggle`, `@radix-ui/react-toggle-group`, `@radix-ui/react-tooltip`, `react-day-picker`, `react-hook-form`, `react-resizable-panels`, `recharts`, `sanitize-html`, `sonner`, `tailwind-merge`, `tailwindcss`, `@tiptap/extension-link`, `@tiptap/extension-placeholder`, `@tiptap/react`, `@tiptap/starter-kit`, `tw-animate-css`, `vaul`, `zod`?**
  _High betweenness centrality (0.175) - this node is a cross-community bridge._
- **Why does `react` connect `react` to `index.ts`, `cn`, `ThemeRenderer.tsx`, `orycms-dropdown.tsx`, `dependencies`, `form.tsx`, `chart.tsx`, `index.ts`?**
  _High betweenness centrality (0.173) - this node is a cross-community bridge._
- **What connects `EMPTY`, `metadata`, `highlights` to the rest of the system?**
  _883 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0606826801517067 - nodes in this community are weakly interconnected._
- **Should `build.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.054612054612054615 - nodes in this community are weakly interconnected._
- **Should `page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11336032388663968 - nodes in this community are weakly interconnected._