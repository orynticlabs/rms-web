"use client";

// Typed calls into restaurant-cafe-backend's Module 02 POS surface (catalog, floor-plan tables,
// orders), via backend-api.ts's Bearer-JWT client — NOT client-api.ts, since this data lives
// only in the new NestJS backend, never in the old Next.js API routes. See AGENTS.md's stale
// "Dashboard modules" section and the plan's Module 02 for why these two backends coexist.

import { backendApi, backendApiUpload } from "./backend-api";

export interface Outlet {
  id: string;
  tenantId: string;
  name: string;
  address: string;
  city: string | null;
  state: string | null;
  pincode: string | null;
  phone: string | null;
  timezone: string;
  currency: string;
  gstin: string | null;
  fssaiNumber: string | null;
  businessHours: string | null;
  legalBusinessName: string | null;
  businessEmail: string | null;
  website: string | null;
  pan: string | null;
  businessType: string | null;
  businessLogoUrl: string | null;
  themeId: string | null;
  storefrontSlug: string | null;
  storefrontStatus: "pending" | "ready" | "error";
  isDefault: boolean;
  isActive: boolean;
}

export interface OutletFields {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  phone?: string;
  timezone?: string;
  currency?: string;
  gstin?: string;
  fssaiNumber?: string;
  legalBusinessName?: string;
  businessEmail?: string;
  website?: string;
  pan?: string;
  businessType?: string;
  businessLogoUrl?: string;
  businessHours?: string;
}

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductVariant {
  id: string;
  label: string;
  price: string;
  sortOrder: number;
}

export interface Modifier {
  id: string;
  name: string;
  priceDelta: string;
  sortOrder: number;
}

export interface ModifierGroup {
  id: string;
  name: string;
  isMultiSelect: boolean;
  minSelect: number;
  maxSelect: number;
  modifiers: Modifier[];
}

export type FoodType = "veg" | "non_veg" | "egg" | "vegan";
export type SpiceLevel = "none" | "mild" | "medium" | "hot";
export type ProductChannel = "dine_in" | "takeaway" | "delivery" | "pos" | "online";

export interface ProductChannelPriceEntry {
  channel: ProductChannel;
  price: string;
}

export interface Product {
  id: string;
  categoryId: string | null;
  category: Category | null;
  name: string;
  description: string | null;
  images: string[];
  highlightIngredients: string[];
  tags: string[];
  dietaryTags: string[];
  isVeg: boolean;
  foodType: FoodType;
  isAvailable: boolean;
  basePrice: string;
  sku: string | null;
  itemType: string | null;
  costPrice: string | null;
  discountPrice: string | null;
  taxRuleId: string | null;
  kitchenNotes: string | null;
  calories: number | null;
  allergens: string[];
  spiceLevel: SpiceLevel | null;
  channels: ProductChannel[];
  prepTimeMinutes: number | null;
  variants: ProductVariant[];
  modifierGroups: { group: ModifierGroup }[];
  channelPrices: ProductChannelPriceEntry[];
}

export interface Floor {
  id: string;
  outletId: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface DiningArea {
  id: string;
  outletId: string;
  floorId: string;
  name: string;
  sortOrder: number;
}

export type TableDisplayStatus =
  | "available"
  | "reserved"
  | "cleaning"
  | "out_of_service"
  | "occupied"
  | "bill_requested"
  | "payment_pending";

export interface TableSessionTable {
  sessionId: string;
  tableId: string;
  isPrimary: boolean;
}

export interface TableSession {
  id: string;
  outletId: string;
  primaryTableId: string;
  guestCount: number | null;
  waiterUserId: string | null;
  source: string;
  billState: "none" | "bill_requested" | "payment_pending" | "settled";
  notes: string | null;
  openedAt: string;
  closedAt: string | null;
  /** Only present from getActiveSession/transferSession/mergeSession/splitSession — the plain
   * list/open-session calls don't include it. More than one row means a merged session. */
  tables?: TableSessionTable[];
}

export interface DiningTable {
  id: string;
  areaId: string;
  label: string;
  name: string | null;
  seats: number;
  displayStatus: TableDisplayStatus;
  activeSession: TableSession | null;
}

export interface CreateOrderItemInput {
  productId: string;
  variantId?: string;
  modifierIds?: string[];
  quantity: number;
  notes?: string;
}

export interface CreateOrderInput {
  orderType?: "dine_in" | "takeaway" | "delivery";
  tableId?: string;
  tableSessionId?: string;
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  items: CreateOrderItemInput[];
}

export interface OrderItem {
  id: string;
  productId: string | null;
  /** Real field name on the backend's OrderItem model — confirmed via a live API response while
   * building the Kitchen Display screen; was previously (and, as far as grep shows, harmlessly)
   * mis-typed here as `name`, a field the API never actually returns. */
  productName: string;
  variantLabel: string | null;
  unitPrice: string;
  quantity: number;
  lineTotal: string;
  status: string;
}

export interface Order {
  id: string;
  orderType: string;
  status: string;
  tableSessionId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  subtotal: string;
  items: OrderItem[];
  createdAt: string;
  /** Resolved server-side from the table session — null for takeaway/delivery. */
  tableLabel?: string | null;
}

export interface TaxRule {
  id: string;
  name: string;
  cgstRatePercent: string;
  sgstRatePercent: string;
  isActive: boolean;
  isDefault: boolean;
}

export interface ServiceChargeRule {
  id: string;
  name: string;
  ratePercent: string;
  isActive: boolean;
  isDefault: boolean;
}

export type BillStatus = "open" | "paid" | "void";
export type DiscountType = "flat" | "percent";

export interface Bill {
  id: string;
  outletId: string;
  tableSessionId: string | null;
  status: BillStatus;
  subtotal: string;
  discountType: DiscountType | null;
  discountValue: string | null;
  discountAmount: string;
  serviceChargeRatePercent: string;
  serviceChargeAmount: string;
  cgstRatePercent: string;
  sgstRatePercent: string;
  cgstAmount: string;
  sgstAmount: string;
  grandTotal: string;
  createdAt: string;
  paidAt: string | null;
  voidedAt: string | null;
  orders: Order[];
}

export interface CreateBillInput {
  tableSessionId?: string;
  orderIds?: string[];
  discountType?: DiscountType;
  discountValue?: number;
}

export type PaymentMethod = "cash" | "card" | "upi" | "wallet" | "other";

export interface SettleTenderInput {
  method: PaymentMethod;
  amount: number;
  reference?: string;
}

export interface Payment {
  id: string;
  billId: string;
  method: PaymentMethod;
  amount: string;
  reference: string | null;
  createdAt: string;
}

export interface SettleBillResult {
  bill: Bill;
  payments: Payment[];
  changeDue: number;
}

export const listOutlets = () => backendApi<Outlet[]>("/outlets");

export const getOutlet = (id: string) => backendApi<Outlet>(`/outlets/${id}`);

export const createOutlet = (input: OutletFields & { name: string }) => backendApi<Outlet>("/outlets", { method: "POST", body: JSON.stringify(input) });

export const updateOutlet = (id: string, input: OutletFields) => backendApi<Outlet>(`/outlets/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const setDefaultOutlet = (id: string) => backendApi<Outlet>(`/outlets/${id}/set-default`, { method: "POST" });

export const deactivateOutlet = (id: string) => backendApi<Outlet>(`/outlets/${id}/deactivate`, { method: "POST" });

export const reactivateOutlet = (id: string) => backendApi<Outlet>(`/outlets/${id}/reactivate`, { method: "POST" });

export const selectTheme = (outletId: string, themeId: string) =>
  backendApi<Outlet>(`/outlets/${outletId}/theme`, { method: "POST", body: JSON.stringify({ themeId }) });

export const provisionStorefront = (outletId: string, input: { slug: string; themeId?: string }) =>
  backendApi<Outlet>(`/outlets/${outletId}/storefront`, { method: "POST", body: JSON.stringify(input) });

export const listCategories = () => backendApi<Category[]>("/tenants/current/categories");

export const createCategory = (input: { name: string; sortOrder?: number }) =>
  backendApi<Category>("/categories", { method: "POST", body: JSON.stringify(input) });

export const updateCategory = (id: string, input: { name?: string; sortOrder?: number; isActive?: boolean }) =>
  backendApi<Category>(`/categories/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const listProductsInCategory = (categoryId: string) =>
  backendApi<Product[]>(`/categories/${categoryId}/products`);

/** Every product for this tenant in one call, including ones with no category (or a deleted
 * one) — the Catalog list page uses this instead of looping listProductsInCategory per known
 * category, which silently hid uncategorized/orphaned products. */
export const listProducts = () => backendApi<Product[]>("/products");

export const getProduct = (id: string) => backendApi<Product>(`/products/${id}`);

export interface CreateProductInput {
  categoryId?: string | null;
  name: string;
  description?: string;
  images?: string[];
  basePrice: number;
  isVeg?: boolean;
  foodType?: FoodType;
  isAvailable?: boolean;
  prepTimeMinutes?: number | null;
  highlightIngredients?: string[];
  tags?: string[];
  dietaryTags?: string[];
  sku?: string | null;
  itemType?: string | null;
  costPrice?: number | null;
  discountPrice?: number | null;
  taxRuleId?: string | null;
  kitchenNotes?: string | null;
  calories?: number | null;
  allergens?: string[];
  spiceLevel?: SpiceLevel | null;
  channels?: ProductChannel[];
}

export const createProduct = (input: CreateProductInput) => backendApi<Product>("/products", { method: "POST", body: JSON.stringify(input) });

export const updateProduct = (id: string, input: Partial<CreateProductInput>) =>
  backendApi<Product>(`/products/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteProduct = (id: string) => backendApi<void>(`/products/${id}`, { method: "DELETE" });

export const setChannelPrice = (productId: string, channel: ProductChannel, price: number) =>
  backendApi<ProductChannelPriceEntry>(`/products/${productId}/channel-prices`, { method: "POST", body: JSON.stringify({ channel, price }) });

export const removeChannelPrice = (productId: string, channel: ProductChannel) =>
  backendApi<void>(`/products/${productId}/channel-prices/${channel}`, { method: "DELETE" });

export const uploadCatalogImage = (file: File) => {
  const form = new FormData();
  form.append("file", file);
  return backendApiUpload<{ url: string; fileId: string }>("/catalog/images", form);
};

export const deleteCatalogImage = (ref: { fileId?: string; url?: string }) =>
  backendApi<void>("/catalog/images", { method: "DELETE", body: JSON.stringify(ref) });

export const addVariant = (productId: string, input: { label: string; price: number; sortOrder?: number }) =>
  backendApi<ProductVariant>(`/products/${productId}/variants`, { method: "POST", body: JSON.stringify(input) });

export const updateVariant = (id: string, input: { label?: string; price?: number; sortOrder?: number }) =>
  backendApi<ProductVariant>(`/variants/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteVariant = (id: string) => backendApi<void>(`/variants/${id}`, { method: "DELETE" });

export const attachModifierGroup = (productId: string, groupId: string) =>
  backendApi<void>(`/products/${productId}/modifier-groups`, { method: "POST", body: JSON.stringify({ groupId }) });

export const detachModifierGroup = (productId: string, groupId: string) =>
  backendApi<void>(`/products/${productId}/modifier-groups/${groupId}`, { method: "DELETE" });

export const listModifierGroups = () => backendApi<ModifierGroup[]>("/modifier-groups");

export const createModifierGroup = (input: { name: string; isMultiSelect?: boolean; minSelect?: number; maxSelect?: number }) =>
  backendApi<ModifierGroup>("/modifier-groups", { method: "POST", body: JSON.stringify(input) });

export const updateModifierGroup = (id: string, input: { name?: string; isMultiSelect?: boolean; minSelect?: number; maxSelect?: number }) =>
  backendApi<ModifierGroup>(`/modifier-groups/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const addModifier = (groupId: string, input: { name: string; priceDelta?: number }) =>
  backendApi<Modifier>(`/modifier-groups/${groupId}/modifiers`, { method: "POST", body: JSON.stringify(input) });

export const updateModifier = (id: string, input: { name?: string; priceDelta?: number; sortOrder?: number }) =>
  backendApi<Modifier>(`/modifiers/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteModifier = (id: string) => backendApi<void>(`/modifiers/${id}`, { method: "DELETE" });

export const listTables = (outletId: string, areaId?: string) =>
  backendApi<DiningTable[]>(`/outlets/${outletId}/tables${areaId ? `?areaId=${areaId}` : ""}`);

export const listFloors = (outletId: string) => backendApi<Floor[]>(`/outlets/${outletId}/floors`);

export const createFloor = (outletId: string, input: { name: string; sortOrder?: number }) =>
  backendApi<Floor>(`/outlets/${outletId}/floors`, { method: "POST", body: JSON.stringify(input) });

export const listAreas = (outletId: string, floorId: string) => backendApi<DiningArea[]>(`/outlets/${outletId}/floors/${floorId}/areas`);

export const createArea = (outletId: string, floorId: string, input: { name: string; sortOrder?: number }) =>
  backendApi<DiningArea>(`/outlets/${outletId}/floors/${floorId}/areas`, { method: "POST", body: JSON.stringify(input) });

export const createTable = (outletId: string, input: { areaId: string; label: string; seats?: number }) =>
  backendApi<DiningTable>(`/outlets/${outletId}/tables`, { method: "POST", body: JSON.stringify(input) });

export const openTableSession = (outletId: string, tableId: string, input?: { guestCount?: number; notes?: string }) =>
  backendApi<TableSession>(`/outlets/${outletId}/tables/${tableId}/sessions`, { method: "POST", body: JSON.stringify(input ?? {}) });

export const closeTableSession = (outletId: string, sessionId: string) =>
  backendApi<TableSession>(`/outlets/${outletId}/sessions/${sessionId}/close`, { method: "POST" });

export const getActiveSession = (outletId: string, tableId: string) =>
  backendApi<TableSession | null>(`/outlets/${outletId}/tables/${tableId}/sessions/active`);

export const transferSession = (outletId: string, sessionId: string, toTableId: string, reason?: string) =>
  backendApi<TableSession>(`/outlets/${outletId}/sessions/${sessionId}/transfer`, { method: "POST", body: JSON.stringify({ toTableId, reason }) });

export const mergeSession = (outletId: string, sessionId: string, tableIds: string[]) =>
  backendApi<TableSession>(`/outlets/${outletId}/sessions/${sessionId}/merge`, { method: "POST", body: JSON.stringify({ tableIds }) });

export const splitSession = (outletId: string, sessionId: string, tableId: string) =>
  backendApi<TableSession>(`/outlets/${outletId}/sessions/${sessionId}/split`, { method: "POST", body: JSON.stringify({ tableId }) });

export interface TableQrCode {
  id: string;
  outletId: string;
  tableId: string;
  token: string;
  label: string;
  isActive: boolean;
  scanCount: number;
  lastScannedAt: string | null;
  createdAt: string;
}

export const listQrCodes = (outletId: string, tableId: string) => backendApi<TableQrCode[]>(`/outlets/${outletId}/tables/${tableId}/qr`);

export const createQrCode = (outletId: string, tableId: string, label?: string) =>
  backendApi<TableQrCode>(`/outlets/${outletId}/tables/${tableId}/qr`, { method: "POST", body: JSON.stringify({ label }) });

export const regenerateQrCode = (outletId: string, qrId: string) =>
  backendApi<TableQrCode>(`/outlets/${outletId}/qr/${qrId}/regenerate`, { method: "POST" });

export const setQrActive = (outletId: string, qrId: string, isActive: boolean) =>
  backendApi<TableQrCode>(`/outlets/${outletId}/qr/${qrId}`, { method: "PATCH", body: JSON.stringify({ isActive }) });

export const createOrder = (outletId: string, input: CreateOrderInput) =>
  backendApi<Order>(`/outlets/${outletId}/orders`, {
    method: "POST",
    body: JSON.stringify(input),
  });

export type OrderStatus = "placed" | "preparing" | "ready" | "served" | "billed" | "cancelled";

export const listOrders = (outletId: string, filter?: { status?: OrderStatus; tableSessionId?: string }) => {
  const params = new URLSearchParams();
  if (filter?.status) params.set("status", filter.status);
  if (filter?.tableSessionId) params.set("tableSessionId", filter.tableSessionId);
  const qs = params.toString();
  return backendApi<Order[]>(`/outlets/${outletId}/orders${qs ? `?${qs}` : ""}`);
};

export const getOrder = (outletId: string, orderId: string) => backendApi<Order>(`/outlets/${outletId}/orders/${orderId}`);

export interface BackendCustomer {
  phone: string;
  name: string;
  orders: number;
  totalSpent: number;
  firstOrder: string;
  lastOrder: string;
  segment: "regulars" | "new" | "lapsed" | null;
}

export const listCustomers = (outletId: string) => backendApi<BackendCustomer[]>(`/outlets/${outletId}/customers`);

export const updateOrderStatus = (outletId: string, orderId: string, status: OrderStatus, note?: string) =>
  backendApi<Order>(`/outlets/${outletId}/orders/${orderId}/status`, { method: "PATCH", body: JSON.stringify({ status, note }) });

export const voidOrderItem = (outletId: string, itemId: string, reason: string) =>
  backendApi<OrderItem>(`/outlets/${outletId}/order-items/${itemId}/void`, { method: "POST", body: JSON.stringify({ reason }) });

export const listTaxRules = () => backendApi<TaxRule[]>("/tenants/current/tax-rules");

export const createTaxRule = (input: { name: string; cgstRatePercent: number; sgstRatePercent: number; isDefault?: boolean }) =>
  backendApi<TaxRule>("/tax-rules", { method: "POST", body: JSON.stringify(input) });

export const listServiceChargeRules = () => backendApi<ServiceChargeRule[]>("/tenants/current/service-charge-rules");

export const createServiceChargeRule = (input: { name: string; ratePercent: number; isDefault?: boolean }) =>
  backendApi<ServiceChargeRule>("/service-charge-rules", { method: "POST", body: JSON.stringify(input) });

export const listBills = (outletId: string) => backendApi<Bill[]>(`/outlets/${outletId}/bills`);

export interface ReportSummary {
  totalSales: number;
  orderCount: number;
  averageOrderValue: number;
  topItems: { name: string; qty: number }[];
  recentBills: { id: string; grandTotal: number; paidAt: string | null; createdAt: string }[];
}

export const getReportSummary = (outletId: string, range: "today" | "7d" | "30d") =>
  backendApi<ReportSummary>(`/outlets/${outletId}/reports/summary?range=${range}`);

export const getBill = (outletId: string, billId: string) => backendApi<Bill>(`/outlets/${outletId}/bills/${billId}`);

export const createBill = (outletId: string, input: CreateBillInput) =>
  backendApi<Bill>(`/outlets/${outletId}/bills`, { method: "POST", body: JSON.stringify(input) });

export const voidBill = (outletId: string, billId: string) =>
  backendApi<Bill>(`/outlets/${outletId}/bills/${billId}/void`, { method: "POST" });

export const settleBill = (outletId: string, billId: string, payments: SettleTenderInput[]) =>
  backendApi<SettleBillResult>(`/outlets/${outletId}/bills/${billId}/settle`, {
    method: "POST",
    body: JSON.stringify({ payments }),
  });

export interface Refund {
  id: string;
  paymentId: string;
  amount: string;
  reason: string;
  createdAt: string;
}

export interface PaymentWithRefunds extends Payment {
  refunds: Refund[];
}

export type CashierShiftStatus = "open" | "closed";

export interface CashierShift {
  id: string;
  outletId: string;
  openedByUserId: string;
  openingFloat: string;
  status: CashierShiftStatus;
  openedAt: string;
  closedByUserId: string | null;
  closingCash: string | null;
  expectedCash: string | null;
  variance: string | null;
  closedAt: string | null;
}

export const listPaymentsForBill = (outletId: string, billId: string) =>
  backendApi<PaymentWithRefunds[]>(`/outlets/${outletId}/bills/${billId}/payments`);

export const refundPayment = (outletId: string, paymentId: string, input: { amount: number; reason: string }) =>
  backendApi<Refund>(`/outlets/${outletId}/payments/${paymentId}/refund`, {
    method: "POST",
    body: JSON.stringify(input),
  });

export const getCurrentShift = (outletId: string) =>
  backendApi<CashierShift | null>(`/outlets/${outletId}/cashier-shifts/current`);

export const openShift = (outletId: string, openingFloat: number) =>
  backendApi<CashierShift>(`/outlets/${outletId}/cashier-shifts/open`, {
    method: "POST",
    body: JSON.stringify({ openingFloat }),
  });

export const closeShift = (outletId: string, shiftId: string, closingCash: number) =>
  backendApi<CashierShift>(`/outlets/${outletId}/cashier-shifts/${shiftId}/close`, {
    method: "POST",
    body: JSON.stringify({ closingCash }),
  });

// --- Kitchen / KDS (Module 02 Phase 3) — app/admin/kds ---

export interface KdsStation {
  id: string;
  outletId: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export type KitchenTicketStatus = "new" | "preparing" | "ready";

export interface KitchenTicketItem {
  ticketId: string;
  orderItemId: string;
  orderItem: OrderItem;
}

export interface KitchenTicket {
  id: string;
  outletId: string;
  orderId: string;
  stationId: string | null;
  status: KitchenTicketStatus;
  createdAt: string;
  readyAt: string | null;
  station: KdsStation | null;
  order: Order;
  /** Resolved server-side from the order's table session — null for takeaway/delivery. */
  tableLabel: string | null;
  items: KitchenTicketItem[];
}

export const listStations = (outletId: string) => backendApi<KdsStation[]>(`/outlets/${outletId}/stations`);

export const createStation = (outletId: string, input: { name: string; sortOrder?: number }) =>
  backendApi<KdsStation>(`/outlets/${outletId}/stations`, { method: "POST", body: JSON.stringify(input) });

export const updateStation = (outletId: string, id: string, input: { name?: string; sortOrder?: number; isActive?: boolean }) =>
  backendApi<KdsStation>(`/outlets/${outletId}/stations/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export interface ProductStation {
  outletId: string;
  productId: string;
  stationId: string;
}

export const listProductStations = (outletId: string) => backendApi<ProductStation[]>(`/outlets/${outletId}/product-stations`);

export const assignProductStation = (outletId: string, productId: string, stationId: string) =>
  backendApi<ProductStation>(`/outlets/${outletId}/product-stations`, { method: "POST", body: JSON.stringify({ productId, stationId }) });

export const unassignProductStation = (outletId: string, productId: string) =>
  backendApi<void>(`/outlets/${outletId}/product-stations/${productId}`, { method: "DELETE" });

export const listTickets = (outletId: string, filter?: { status?: KitchenTicketStatus; stationId?: string }) => {
  const params = new URLSearchParams();
  if (filter?.status) params.set("status", filter.status);
  if (filter?.stationId) params.set("stationId", filter.stationId);
  const qs = params.toString();
  return backendApi<KitchenTicket[]>(`/outlets/${outletId}/kitchen-tickets${qs ? `?${qs}` : ""}`);
};

export const updateTicketStatus = (outletId: string, ticketId: string, status: KitchenTicketStatus) =>
  backendApi<KitchenTicket>(`/outlets/${outletId}/kitchen-tickets/${ticketId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

export type ReservationStatus = "new" | "confirmed" | "seated" | "declined" | "cancelled" | "no_show";
export type ReservationSource = "website" | "staff";

export interface Reservation {
  id: string;
  outletId: string;
  customerName: string;
  customerPhone: string;
  partySize: number;
  reservedFor: string;
  notes: string;
  status: ReservationStatus;
  source: ReservationSource;
  tableId: string | null;
  createdAt: string;
  updatedAt: string;
  table: { id: string; label: string } | null;
}

export interface ReservationInput {
  customerName: string;
  customerPhone: string;
  partySize: number;
  reservedFor: string;
  notes?: string;
  source?: ReservationSource;
  tableId?: string | null;
}

export const listReservations = (outletId: string, range?: { from?: string; to?: string }) => {
  const params = new URLSearchParams();
  if (range?.from) params.set("from", range.from);
  if (range?.to) params.set("to", range.to);
  const qs = params.toString();
  return backendApi<Reservation[]>(`/outlets/${outletId}/reservations${qs ? `?${qs}` : ""}`);
};

export const createReservation = (outletId: string, input: ReservationInput) =>
  backendApi<Reservation>(`/outlets/${outletId}/reservations`, { method: "POST", body: JSON.stringify(input) });

export const updateReservation = (
  outletId: string,
  reservationId: string,
  input: Partial<ReservationInput> & { status?: ReservationStatus },
) => backendApi<Reservation>(`/outlets/${outletId}/reservations/${reservationId}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteReservation = (outletId: string, reservationId: string) =>
  backendApi<void>(`/outlets/${outletId}/reservations/${reservationId}`, { method: "DELETE" });

export interface IngredientCategory {
  id: string;
  outletId: string;
  name: string;
  sortOrder: number;
}

export type StockMovementReason = "order" | "cancellation" | "manual";

export interface Ingredient {
  id: string;
  outletId: string;
  categoryId: string | null;
  name: string;
  unit: string;
  stockQuantity: string;
  minStockQuantity: string;
  category: { id: string; name: string } | null;
}

export interface StockMovement {
  id: string;
  outletId: string;
  ingredientId: string;
  orderId: string | null;
  quantity: string;
  reason: StockMovementReason;
  createdAt: string;
}

export interface RecipeLine {
  outletId: string;
  productId: string;
  ingredientId: string;
  quantity: string;
  ingredient: Ingredient;
}

export const listIngredientCategories = (outletId: string) => backendApi<IngredientCategory[]>(`/outlets/${outletId}/ingredient-categories`);

export const createIngredientCategory = (outletId: string, input: { name: string; sortOrder?: number }) =>
  backendApi<IngredientCategory>(`/outlets/${outletId}/ingredient-categories`, { method: "POST", body: JSON.stringify(input) });

export const listIngredients = (outletId: string) => backendApi<Ingredient[]>(`/outlets/${outletId}/ingredients`);

export const createIngredient = (
  outletId: string,
  input: { name: string; unit?: string; stockQuantity?: number; minStockQuantity?: number; categoryId?: string | null },
) => backendApi<Ingredient>(`/outlets/${outletId}/ingredients`, { method: "POST", body: JSON.stringify(input) });

export const updateIngredient = (
  outletId: string,
  ingredientId: string,
  input: Partial<{ name: string; unit: string; stockQuantity: number; minStockQuantity: number; categoryId: string | null }>,
) => backendApi<Ingredient>(`/outlets/${outletId}/ingredients/${ingredientId}`, { method: "PATCH", body: JSON.stringify(input) });

export const adjustStock = (outletId: string, ingredientId: string, delta: number) =>
  backendApi<Ingredient>(`/outlets/${outletId}/ingredients/${ingredientId}/adjust`, { method: "POST", body: JSON.stringify({ delta }) });

export const listStockMovements = (outletId: string, ingredientId: string) =>
  backendApi<StockMovement[]>(`/outlets/${outletId}/ingredients/${ingredientId}/movements`);

export const getRecipe = (outletId: string, productId: string) => backendApi<RecipeLine[]>(`/outlets/${outletId}/products/${productId}/recipe`);

export const setRecipe = (outletId: string, productId: string, lines: { ingredientId: string; quantity: number }[]) =>
  backendApi<RecipeLine[]>(`/outlets/${outletId}/products/${productId}/recipe`, { method: "POST", body: JSON.stringify({ lines }) });

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  status: string;
}

export interface Role {
  id: string;
  tenantId: string | null;
  name: string;
  permissions: { permission: { key: string } }[];
}

export interface StaffMember {
  userId: string;
  outletId: string;
  roleId: string;
  user: StaffUser;
  role: { id: string; name: string };
}

export const listStaff = (outletId: string) => backendApi<StaffMember[]>(`/outlets/${outletId}/staff`);

export const listRoles = () => backendApi<Role[]>("/roles");

export const inviteStaff = (outletId: string, input: { name: string; email: string; password: string; roleId: string }) =>
  backendApi<StaffMember>(`/outlets/${outletId}/staff`, { method: "POST", body: JSON.stringify(input) });

export const updateStaffRole = (outletId: string, userId: string, roleId: string) =>
  backendApi<StaffMember>(`/outlets/${outletId}/staff/${userId}`, { method: "PATCH", body: JSON.stringify({ roleId }) });

export const removeStaff = (outletId: string, userId: string) =>
  backendApi<void>(`/outlets/${outletId}/staff/${userId}`, { method: "DELETE" });

// ── Restaurant brand, logo, overview, settings, account, AI ─────────────────────────────────

/** Fired on window after the business name or logo changes, so every brand display refreshes. */
export const BRAND_UPDATED_EVENT = "rms:brand-updated";
export const announceBrandUpdated = () => window.dispatchEvent(new Event(BRAND_UPDATED_EVENT));

export interface TenantInfo {
  id: string;
  businessName: string;
  displayId: string | null;
}

export const getTenant = () => backendApi<TenantInfo>("/tenants/current");

export const updateTenant = (businessName: string) =>
  backendApi<TenantInfo>("/tenants/current", { method: "PATCH", body: JSON.stringify({ businessName }) });

export const uploadOutletLogo = (outletId: string, file: File) => {
  const form = new FormData();
  form.append("file", file);
  return backendApiUpload<Outlet>(`/outlets/${outletId}/logo`, form);
};

export const removeOutletLogo = (outletId: string) => backendApi<Outlet>(`/outlets/${outletId}/logo`, { method: "DELETE" });

export type OverviewTableStatus = "free" | "occupied" | "reserved" | "cleaning";

export interface RestaurantOverview {
  today: {
    sales: number;
    salesDelta: number;
    orders: number;
    activeOrders: number;
    aov: number;
    aovDelta: number;
    dineIn: number;
    dineInDelta: number;
    reservations: number;
    reservationsPending: number;
  };
  sales: Record<"Today" | "7D" | "30D", { d: string; v: number }[]>;
  channels: { name: string; orders: number; sales: number }[];
  kitchen: { avgPrepMinutes: number | null; tickets: { kot: string; table: string; items: string; minutes: number; status: string }[] };
  topItems: { name: string; qty: number }[];
  tables: { total: number; occupied: number; turnover: number; layout: { id: string; status: OverviewTableStatus }[] };
  lowStock: { name: string; left: string; par: string }[];
  recentOrders: { id: string; time: string; customer: string; items: number; channel: string; status: string; amount: number }[];
}

export const getOverview = (outletId: string) => backendApi<RestaurantOverview>(`/outlets/${outletId}/overview`);

export const getVoiceSettings = () => backendApi<import("./voice-settings-types").VoiceAnnouncementSettings>("/tenants/current/voice-settings");

export const updateVoiceSettings = (settings: import("./voice-settings-types").VoiceAnnouncementSettings) =>
  backendApi<import("./voice-settings-types").VoiceAnnouncementSettings>("/tenants/current/voice-settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });

export interface AccountProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  bio: string | null;
  avatarUrl: string | null;
  country: string;
  userDisplayId: string | null;
  tenant: { id: string; businessName: string; restaurantDisplayId: string | null };
}

export const getProfile = () => backendApi<AccountProfile>("/account/profile");

export const updateProfile = (input: { name: string; phone?: string | null; bio?: string | null; country?: string | null; jobTitle?: string | null }) =>
  backendApi<AccountProfile>("/account/profile", { method: "PATCH", body: JSON.stringify(input) });

export const uploadAvatar = (file: Blob, name = "avatar.jpg") => {
  const form = new FormData();
  form.append("file", file, name);
  return backendApiUpload<{ avatarUrl: string }>("/account/profile/avatar", form);
};

export const removeAvatar = () => backendApi<{ avatarUrl: null }>("/account/profile/avatar", { method: "DELETE" });

export const summarizeBio = (text: string) =>
  backendApi<{ summary: string }>("/account/profile/summarize-bio", { method: "POST", body: JSON.stringify({ text }) });

export const changePassword = (currentPassword: string, newPassword: string) =>
  backendApi<void>("/account/password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) });

export const logout = () => backendApi<void>("/auth/logout", { method: "POST" }).catch(() => undefined);

export const aiDescribeMenuItem = (name: string, notes: string) =>
  backendApi<{ description: string }>("/ai/menu/describe", { method: "POST", body: JSON.stringify({ name, notes }) });

export interface Insight {
  tone: "opportunity" | "risk" | "info";
  title: string;
  body: string;
}
export interface StatusItem {
  label: string;
  value: string;
  tone: "ok" | "attention";
}
export interface ActivityItem {
  kind: "order" | "kitchen" | "reservation";
  text: string;
  meta: string;
}

export const getInsights = (outletId: string) =>
  backendApi<{ insights: Insight[]; configured: boolean; error?: boolean; status: StatusItem[]; activity: ActivityItem[] }>(
    `/outlets/${outletId}/insights`,
  );

export const updateTableSession = (
  outletId: string,
  sessionId: string,
  input: { guestCount?: number; notes?: string; billState?: TableSession["billState"] },
) => backendApi<TableSession>(`/outlets/${outletId}/sessions/${sessionId}`, { method: "PATCH", body: JSON.stringify(input) });
