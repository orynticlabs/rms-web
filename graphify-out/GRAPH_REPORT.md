# Graph Report - rms-web  (2026-12-15)

## Corpus Check
- 219 files · ~133,168 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1981 nodes · 3924 edges · 148 communities (85 shown, 63 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.7)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ac9332c4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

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
- CLAUDE.md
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
- index.ts
- analytics.ts
- table-qr.ts
- page.tsx
- route.ts
- @tiptap/react
- build
- scripts
- index.ts
- prepackage.mjs
- files
- Server integration: catalog & OryCMS (orynticlabs-web)
- Electron shell
- package.json
- Page layout convention
- proxy.ts
- @radix-ui/react-slot
- README.md

## God Nodes (most connected - your core abstractions)
1. `cn()` - 159 edges
2. `backendApi()` - 113 edges
3. `listOutlets()` - 36 edges
4. `Button` - 27 edges
5. `str()` - 25 edges
6. `ThemeSectionProps` - 24 edges
7. `AppShell()` - 23 edges
8. `CatalogItemPage()` - 21 edges
9. `PageHeader()` - 20 edges
10. `Input` - 20 edges

## Surprising Connections (you probably didn't know these)
- `Panel()` --calls--> `cn()`  [EXTRACTED]
  app/admin/catalog/items/[itemId]/page.tsx → orycms/lib/utils.ts
- `PosPage()` --indirect_call--> `line()`  [INFERRED]
  app/admin/pos/page.tsx → instrumentation-node.ts
- `Card()` --calls--> `cn()`  [EXTRACTED]
  app/admin/profile/page.tsx → orycms/lib/utils.ts
- `Card()` --calls--> `cn()`  [EXTRACTED]
  app/admin/settings/page.tsx → orycms/lib/utils.ts
- `ProvisioningCard()` --calls--> `cn()`  [EXTRACTED]
  app/admin/site/page.tsx → orycms/lib/utils.ts

## Import Cycles
- 3-file cycle: `orycms/theme-packages/food-hospitality/scoop-shop/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/scoop-shop/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/brunch-club/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/brunch-club/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/cafe-bloom/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/cafe-hearth/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/cafe-hearth/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/chai-adda/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/chai-adda/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/daily-grind/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/daily-grind/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/forno-napoli/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/forno-napoli/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/green-bowl/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/green-bowl/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/masala-junction/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/masala-junction/index.ts`
- 3-file cycle: `orycms/theme-packages/food-hospitality/restro-noir/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/restro-noir/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/_studio/build.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/scoop-shop/index.ts -> orycms/theme-packages/food-hospitality/_studio/build.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/_studio/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/scoop-shop/index.ts -> orycms/theme-packages/food-hospitality/_studio/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/scoop-shop/index.ts -> orycms/themes/index.ts -> orycms/themes/server/theme.availability.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/scoop-shop/index.ts`
- 4-file cycle: `orycms/theme-packages/_shared/variant.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/brunch-club/index.ts -> orycms/theme-packages/_shared/variant.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/brunch-club/index.ts -> orycms/theme-packages/food-hospitality/cafe-hearth/index.ts -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/brunch-club/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/brunch-club/index.ts -> orycms/themes/index.ts -> orycms/themes/server/theme.availability.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/brunch-club/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/cafe-bloom/index.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/sections/ContactFooter.tsx -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/cafe-bloom/index.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/sections/Hero.tsx -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/cafe-bloom/index.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/sections/MenuGrid.tsx -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/index.ts`
- 4-file cycle: `orycms/theme-packages/food-hospitality/cafe-bloom/index.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/sections/Navbar.tsx -> orycms/themes/index.ts -> orycms/themes/theme.registry.ts -> orycms/theme-packages/food-hospitality/cafe-bloom/index.ts`

## Communities (148 total, 63 thin omitted)

### Community 0 - "index.ts"
Cohesion: 0.11
Nodes (22): components, config, manifest, MenuGrid(), MenuGrid(), fieldStyle, ReservationForm(), to24h() (+14 more)

### Community 1 - "build.ts"
Cohesion: 0.06
Nodes (50): components, config, manifest, config, manifest, spec, config, manifest (+42 more)

### Community 2 - "page.tsx"
Cohesion: 0.14
Nodes (20): InviteStaffDialog(), StaffPage(), AvatarCropDialog(), AvatarCropDialogProps, DialogContent, DialogDescription, DialogFooter(), DialogHeader() (+12 more)

### Community 3 - "cn"
Cohesion: 0.10
Nodes (23): MockBadge(), STYLES, ThemeStatusBadge(), Breadcrumb, BreadcrumbEllipsis(), BreadcrumbItem, BreadcrumbLink, BreadcrumbList (+15 more)

### Community 4 - "manifest.json"
Cohesion: 0.05
Nodes (37): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, highlights (+29 more)

### Community 5 - "manifest.json"
Cohesion: 0.05
Nodes (37): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, highlights (+29 more)

### Community 6 - "manifest.json"
Cohesion: 0.05
Nodes (37): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, highlights (+29 more)

### Community 7 - "manifest.json"
Cohesion: 0.05
Nodes (37): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, highlights (+29 more)

### Community 8 - "manifest.json"
Cohesion: 0.05
Nodes (37): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, highlights (+29 more)

### Community 9 - "manifest.json"
Cohesion: 0.05
Nodes (37): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, highlights (+29 more)

### Community 10 - "manifest.json"
Cohesion: 0.05
Nodes (37): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, highlights (+29 more)

### Community 11 - "manifest.json"
Cohesion: 0.05
Nodes (37): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, highlights (+29 more)

### Community 12 - "manifest.json"
Cohesion: 0.05
Nodes (36): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, home (+28 more)

### Community 13 - "manifest.json"
Cohesion: 0.05
Nodes (36): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, home (+28 more)

### Community 14 - "manifest.json"
Cohesion: 0.05
Nodes (36): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, home (+28 more)

### Community 15 - "manifest.json"
Cohesion: 0.05
Nodes (36): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, highlights (+28 more)

### Community 16 - "manifest.json"
Cohesion: 0.05
Nodes (36): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, highlights (+28 more)

### Community 17 - "Topbar.tsx"
Cohesion: 0.17
Nodes (14): Dashboard(), toAnnounceable(), fetchNotifications(), FILTERS, inr(), NotificationBell(), OryCMSNotification, OryCMSNotificationType (+6 more)

### Community 18 - "utils.ts"
Cohesion: 0.07
Nodes (19): AccordionContent, AccordionItem, AccordionTrigger, Alert, AlertDescription, AlertTitle, alertVariants, HoverCardContent (+11 more)

### Community 19 - "manifest.json"
Cohesion: 0.06
Nodes (35): booking, contact, contact-footer, cta-banner, gallery, gallery-grid, hero, home (+27 more)

### Community 20 - "compilerOptions"
Cohesion: 0.06
Nodes (35): app/**/*.ts, app/**/*.tsx, DOM, DOM.Iterable, ES2022, global.d.ts, next.config.ts, .next/dev/types/**/*.ts (+27 more)

### Community 21 - "getSessionUser"
Cohesion: 0.13
Nodes (26): KdsPage(), kot(), LANES, minutesSince(), StationsDialog(), CartLine, money(), PosPage() (+18 more)

### Community 22 - "menu.ts"
Cohesion: 0.16
Nodes (22): VoiceAnnouncementsCard(), originToSource(), useVoiceAnnouncer(), getVoiceSettings(), updateVoiceSettings(), AnnounceableOrder, AnnounceableOrderItem, buildAnnouncementText() (+14 more)

### Community 23 - "sidebar.tsx"
Cohesion: 0.06
Nodes (36): SheetContent, SheetContentProps, SheetDescription, SheetFooter(), SheetHeader(), SheetOverlay, SheetTitle, sheetVariants (+28 more)

### Community 24 - "page.tsx"
Cohesion: 0.16
Nodes (16): PREVIEW_WIDTH, PreviewDevice, ThemePreviewFrame(), ThemePreviewPane(), ThemeThumbnail(), useCarousel(), useChart(), useFormField() (+8 more)

### Community 25 - "Dashboard.tsx"
Cohesion: 0.16
Nodes (14): Card(), Delta(), ExecMetrics(), Hero(), OrderChannels(), RecentOrdersTable(), SalesChart(), Segmented() (+6 more)

### Community 26 - "devDependencies"
Cohesion: 0.10
Nodes (21): electron, electron-builder, devDependencies, electron, electron-builder, @tailwindcss/postcss, @types/bcryptjs, @types/node (+13 more)

### Community 27 - "db.ts"
Cohesion: 0.14
Nodes (22): money(), NEXT_LABEL, NEXT_STATUS, OrderCard(), OrderQueuePage(), STATUS_COLOR, STATUS_LABEL, billRequested() (+14 more)

### Community 28 - "theme.types.ts"
Cohesion: 0.10
Nodes (21): PAGE_TYPES, SECTION_LABELS, SECTION_TYPES, SUPPORTED_RENDERER, THEME_CATEGORIES, THEME_STATUSES, PlanEligibility, PlanRef (+13 more)

### Community 29 - "page.tsx"
Cohesion: 0.07
Nodes (62): AreaWithTables, FloorPlanPage(), STATUS_LABEL, STATUS_STYLE, backendApi(), AccountProfile, BillStatus, CashierShiftStatus (+54 more)

### Community 30 - "session.ts"
Cohesion: 0.16
Nodes (15): money(), PaidBillCard(), PaymentsPage(), RefundDialog(), Input, Label, labelVariants, PasswordInput (+7 more)

### Community 31 - "storefront-config.ts"
Cohesion: 0.17
Nodes (17): BillCard(), BillingPage(), money(), PAYMENT_METHODS, RatesSetupDialog(), SettleDialog(), Bill, createBill() (+9 more)

### Community 32 - "theme.fields.ts"
Cohesion: 0.17
Nodes (15): CustomerThemeConfig, EditablePropertyDefinition, EditorSelection, FieldError, MockWorkspace, SaveState, ThemeDefaultConfig, collect() (+7 more)

### Community 33 - "AppShell.tsx"
Cohesion: 0.17
Nodes (13): AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter(), AlertDialogHeader(), AlertDialogOverlay, AlertDialogTitle (+5 more)

### Community 34 - "react"
Cohesion: 0.20
Nodes (12): COUNTRY_CODES, CountryCode, PhoneInput(), PhoneInputProps, splitValue(), SelectContent, SelectItem, SelectLabel (+4 more)

### Community 35 - "menubar.tsx"
Cohesion: 0.12
Nodes (11): Menubar, MenubarCheckboxItem, MenubarContent, MenubarItem, MenubarLabel, MenubarRadioItem, MenubarSeparator, MenubarShortcut() (+3 more)

### Community 36 - "orders.ts"
Cohesion: 0.25
Nodes (12): build(), config, manifest, u(), build(), config, manifest, MENU_CATEGORIES (+4 more)

### Community 37 - "instrumentation-node.ts"
Cohesion: 0.24
Nodes (11): OutletDialog(), OutletsPage(), Badge(), BadgeProps, badgeVariants, createOutlet(), deactivateOutlet(), OutletFields (+3 more)

### Community 38 - "ThemeRenderer.tsx"
Cohesion: 0.18
Nodes (9): FormControl, FormDescription, FormFieldContext, FormFieldContextValue, FormItem, FormItemContext, FormItemContextValue, FormLabel (+1 more)

### Community 39 - "orycms-dropdown.tsx"
Cohesion: 0.15
Nodes (13): DropdownOption, getSmartDropdownAlignment(), OryCMSDropdown(), OryCMSDropdownCheckboxItem, OryCMSDropdownContent, OryCMSDropdownContentProps, OryCMSDropdownItem, OryCMSDropdownItemDef (+5 more)

### Community 40 - "page.tsx"
Cohesion: 0.13
Nodes (16): BUSINESS_TYPE_LABEL, BusinessProfileCard(), Card(), EditableKey, editableSlice(), EMPTY_PROFILE, toProfile(), BUSINESS_TYPES (+8 more)

### Community 41 - "dependencies"
Cohesion: 0.15
Nodes (13): cmdk, embla-carousel-react, input-otp, dependencies, cmdk, embla-carousel-react, input-otp, @radix-ui/react-aspect-ratio (+5 more)

### Community 42 - "carousel.tsx"
Cohesion: 0.15
Nodes (12): Carousel, CarouselApi, CarouselContent, CarouselContext, CarouselContextProps, CarouselItem, CarouselNext, CarouselOptions (+4 more)

### Community 43 - "page.tsx"
Cohesion: 0.06
Nodes (36): AutoConfigDecision, ChecklistRow(), claimSlug(), decisionsFor(), loadStatus(), ProvisioningCard(), SitePage(), SiteStatus (+28 more)

### Community 44 - "form.tsx"
Cohesion: 0.22
Nodes (8): Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow

### Community 45 - "chart.tsx"
Cohesion: 0.18
Nodes (13): Card(), COUNTRIES, EMPTY, ProfileFields, ProfilePage(), Avatar, AvatarFallback, AvatarImage (+5 more)

### Community 46 - "Agent instructions: Restaurant & Café Management OS"
Cohesion: 0.12
Nodes (15): Agent instructions: Restaurant & Café Management OS, Build order: design UI/UX first, then backend/DB, Dashboard modules: tables, reservations, kitchen, analytics, Database: Prisma schema + migrations first (read before any work), Live storefront sync + orders, Migration checklist — update this, not just memory, every time a screen moves, Never, Next.js upgrade reminders (+7 more)

### Community 47 - "page.tsx"
Cohesion: 0.38
Nodes (8): ASPECTS, ImageCropDialog(), canvasToBlob(), cropAndCompress(), getImageDimensions(), loadImage(), PixelCrop, QUALITY_STEPS

### Community 48 - "context-menu.tsx"
Cohesion: 0.20
Nodes (9): ContextMenuCheckboxItem, ContextMenuContent, ContextMenuItem, ContextMenuLabel, ContextMenuRadioItem, ContextMenuSeparator, ContextMenuShortcut(), ContextMenuSubContent (+1 more)

### Community 49 - "plan-features.ts"
Cohesion: 0.08
Nodes (37): GuestsPage(), money(), Segment, SEGMENTS, InsightsPage(), money(), Range, AddBookingDialog() (+29 more)

### Community 50 - "alert-dialog.tsx"
Cohesion: 0.13
Nodes (20): ICON_NAMES, CtaBanner(), LAYOUTS, Hero(), LAYOUTS, Highlights(), Item, LAYOUTS (+12 more)

### Community 51 - "sheet.tsx"
Cohesion: 0.29
Nodes (10): searchGroups, Command, CommandDialog(), CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList (+2 more)

### Community 52 - "table.tsx"
Cohesion: 0.20
Nodes (7): ChartConfig, ChartContainer, ChartContext, ChartContextProps, ChartLegendContent, ChartTooltipContent, THEMES

### Community 53 - "index.ts"
Cohesion: 0.19
Nodes (17): Topbar(), authFetch(), backendApiUpload(), BackendUser, clearStoredRefreshToken(), desktopLogin(), desktopLogout(), getStoredRefreshToken() (+9 more)

### Community 54 - "Server integration: catalog & OryCMS (orynticlabs-web)"
Cohesion: 0.21
Nodes (25): PublicMenu(), ContactFooter(), ContactFooter(), Navbar(), OpeningHours(), BrandMark(), contactOf(), digits() (+17 more)

### Community 55 - "layout.tsx"
Cohesion: 0.10
Nodes (23): metadata, AccountCard(), metadata, viewport, AdminLoadingGate(), AppSidebar(), ChildItem, Item (+15 more)

### Community 56 - "route.ts"
Cohesion: 0.29
Nodes (6): Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle

### Community 57 - "navigation-menu.tsx"
Cohesion: 0.28
Nodes (5): highlights, LoginForm(), Step, Separator, onAutofillSync()

### Community 58 - "card.tsx"
Cohesion: 0.22
Nodes (8): DropdownMenuCheckboxItem, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut(), DropdownMenuSubContent, DropdownMenuSubTrigger

### Community 59 - "toggle-group.tsx"
Cohesion: 0.33
Nodes (5): ToggleGroup, ToggleGroupContext, ToggleGroupItem, Toggle, toggleVariants

### Community 60 - "theme.assets.ts"
Cohesion: 0.25
Nodes (7): NavigationMenu, NavigationMenuContent, NavigationMenuIndicator, NavigationMenuList, NavigationMenuTrigger, navigationMenuTriggerStyle, NavigationMenuViewport

### Community 61 - "middleware.ts"
Cohesion: 0.17
Nodes (12): SECTION_FOR_PAGE, PLATFORM_CREDIT, PlatformCredit(), accentBackground(), BUTTON_RADIUS, loadedFonts, themeCssVars(), ThemeRenderer() (+4 more)

### Community 62 - "layout.tsx"
Cohesion: 0.29
Nodes (4): inter, metadata, nextConfig, !.next

### Community 65 - "cmdk"
Cohesion: 0.25
Nodes (6): DrawerContent, DrawerDescription, DrawerFooter(), DrawerHeader(), DrawerOverlay, DrawerTitle

### Community 66 - "date-fns"
Cohesion: 0.29
Nodes (3): isDesktopApp(), RestroDesktopBridge, Window

### Community 68 - "ioredis"
Cohesion: 0.38
Nodes (5): baseOf(), isAllowedAsset(), LIBRARY, MOCK_ASSETS, MockAsset

### Community 71 - "next.config.ts"
Cohesion: 0.06
Nodes (48): PublicMenuPage(), accentBtn, Checkout(), heading, loadGuest(), saveGuest(), slug(), Tab (+40 more)

### Community 89 - "@radix-ui/react-radio-group"
Cohesion: 0.19
Nodes (14): BackendConfig, configPath(), defaults(), loadBackendConfig(), __dirname, launchPackaged(), registerAuthTokenHandlers(), TOKEN_MAGIC (+6 more)

### Community 93 - "@radix-ui/react-slider"
Cohesion: 0.08
Nodes (40): ALLOWED_IMAGE_TYPES, CatalogItemPage(), CHANNELS, FOOD_TYPES, money(), Panel(), SPICE_LEVELS, summarizeDescription() (+32 more)

### Community 115 - "CLAUDE.md"
Cohesion: 0.14
Nodes (13): compilerOptions, esModuleInterop, module, moduleResolution, outDir, rootDir, skipLibCheck, strict (+5 more)

### Community 131 - "page.tsx"
Cohesion: 0.17
Nodes (17): AddIngredientDialog(), IngredientsTab(), ManageCategoriesDialog(), RecipesTab(), TabsContent, TabsList, TabsTrigger, adjustStock() (+9 more)

### Community 134 - "build"
Cohesion: 0.18
Nodes (11): build, appId, extraResources, icon, mac, productName, win, category (+3 more)

### Community 135 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, dist:mac, dist:win, electron:build, electron:compile, electron:dev (+2 more)

### Community 137 - "index.ts"
Cohesion: 0.33
Nodes (8): Availability, canRemovePlatformCredit(), customerAvailability(), planIdFor(), slug(), ThemeAvailabilityInput, COMPONENT_REGISTRIES, ThemeStatus

### Community 138 - "prepackage.mjs"
Cohesion: 0.22
Nodes (6): BACKEND_ROOT, backendResourceDir, FRONTEND_ROOT, frontendResourceDir, RESOURCES_ROOT, standaloneDir

### Community 141 - "files"
Cohesion: 0.25
Nodes (7): files, !node_modules, !app, electron-dist/**/*, !orycms, !resources, !scripts

### Community 142 - "Server integration: catalog & OryCMS (orynticlabs-web)"
Cohesion: 0.25
Nodes (7): ✅ Built: login against the catalog identity, ✅ Built (partial): reading onboarding data (`catalog_onboarding_requests`), ✅ Built: shared database, no HTTP call needed, Required env vars when deployed, Server integration: catalog & OryCMS (orynticlabs-web), To build: password reset, To build: webhook receiver — catalog → this app

### Community 143 - "Electron shell"
Cohesion: 0.33
Nodes (5): Building and packaging (production — the installed app spawns its own servers), Development commands (unchanged — dev mode never spawns servers itself), Electron shell, Environment variables, What's secure by default, and why

### Community 144 - "package.json"
Cohesion: 0.33
Nodes (5): main, name, private, type, version

### Community 146 - "Page layout convention"
Cohesion: 0.40
Nodes (4): Checklist for a new page, No exceptions, no narrower default, Page layout convention, The root container

### Community 147 - "proxy.ts"
Cohesion: 0.60
Nodes (4): config, isAssetOrApiPath(), proxy(), RESERVED_LABELS

## Knowledge Gaps
- **967 isolated node(s):** `PAYMENT_METHODS`, `FOOD_TYPES`, `CHANNELS`, `AvailabilityFilter`, `STATUS_STYLE` (+962 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **63 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `cn` to `index.ts`, `page.tsx`, `page.tsx`, `Topbar.tsx`, `utils.ts`, `getSessionUser`, `sidebar.tsx`, `page.tsx`, `Dashboard.tsx`, `db.ts`, `page.tsx`, `session.ts`, `AppShell.tsx`, `react`, `menubar.tsx`, `instrumentation-node.ts`, `ThemeRenderer.tsx`, `orycms-dropdown.tsx`, `page.tsx`, `carousel.tsx`, `page.tsx`, `form.tsx`, `chart.tsx`, `page.tsx`, `context-menu.tsx`, `plan-features.ts`, `alert-dialog.tsx`, `sheet.tsx`, `table.tsx`, `index.ts`, `Server integration: catalog & OryCMS (orynticlabs-web)`, `layout.tsx`, `route.ts`, `navigation-menu.tsx`, `card.tsx`, `toggle-group.tsx`, `theme.assets.ts`, `cmdk`, `@radix-ui/react-slider`?**
  _High betweenness centrality (0.149) - this node is a cross-community bridge._
- **Why does `dependencies` connect `dependencies` to `index.ts`, `analytics.ts`, `table-qr.ts`, `route.ts`, `@tiptap/react`, `package.json`, `page.tsx`, `@radix-ui/react-slot`, `class-variance-authority`, `clsx`, `lucide-react`, `next`, `next-themes`, `@radix-ui/react-alert-dialog`, `@radix-ui/react-aspect-ratio`, `@radix-ui/react-avatar`, `@radix-ui/react-checkbox`, `@radix-ui/react-collapsible`, `@radix-ui/react-context-menu`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-hover-card`, `@radix-ui/react-label`, `@radix-ui/react-menubar`, `@radix-ui/react-navigation-menu`, `@radix-ui/react-popover`, `@radix-ui/react-progress`, `@radix-ui/react-scroll-area`, `@radix-ui/react-select`, `@radix-ui/react-separator`, `@radix-ui/react-switch`, `@radix-ui/react-tabs`, `@radix-ui/react-toggle`, `@radix-ui/react-toggle-group`, `@radix-ui/react-tooltip`, `react-day-picker`, `react-hook-form`, `react-resizable-panels`, `recharts`, `sanitize-html`, `sonner`, `tailwind-merge`, `tailwindcss`, `@tiptap/extension-link`, `@tiptap/extension-placeholder`, `@tiptap/react`, `@tiptap/starter-kit`, `tw-animate-css`, `vaul`, `zod`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Why does `react` connect `page.tsx` to `index.ts`, `AppShell.tsx`, `orycms-dropdown.tsx`, `dependencies`, `Server integration: catalog & OryCMS (orynticlabs-web)`, `layout.tsx`, `middleware.ts`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **What connects `PAYMENT_METHODS`, `FOOD_TYPES`, `CHANNELS` to the rest of the system?**
  _967 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11382113821138211 - nodes in this community are weakly interconnected._
- **Should `build.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06293706293706294 - nodes in this community are weakly interconnected._
- **Should `page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14 - nodes in this community are weakly interconnected._