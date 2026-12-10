"use client";

// Typed calls into restaurant-cafe-backend's Module 02 POS surface (catalog, floor-plan tables,
// orders), via backend-api.ts's Bearer-JWT client — NOT client-api.ts, since this data lives
// only in the new NestJS backend, never in the old Next.js API routes. See AGENTS.md's stale
// "Dashboard modules" section and the plan's Module 02 for why these two backends coexist.

import { backendApi } from "./backend-api";

export interface Outlet {
  id: string;
  tenantId: string;
  name: string;
  address: string;
  isDefault: boolean;
  isActive: boolean;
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

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  images: string[];
  highlightIngredients: string[];
  tags: string[];
  isVeg: boolean;
  isAvailable: boolean;
  basePrice: string;
  prepTimeMinutes: number | null;
  variants: ProductVariant[];
  modifierGroups: { group: ModifierGroup }[];
}

export type TableDisplayStatus =
  | "available"
  | "reserved"
  | "cleaning"
  | "out_of_service"
  | "occupied"
  | "bill_requested"
  | "payment_pending";

export interface DiningTable {
  id: string;
  areaId: string;
  label: string;
  name: string | null;
  seats: number;
  displayStatus: TableDisplayStatus;
  activeSession: { id: string } | null;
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
  productId: string;
  name: string;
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
  subtotal: string;
  items: OrderItem[];
  createdAt: string;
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

export const listCategories = () => backendApi<Category[]>("/tenants/current/categories");

export const listProductsInCategory = (categoryId: string) =>
  backendApi<Product[]>(`/categories/${categoryId}/products`);

export const listTables = (outletId: string) =>
  backendApi<DiningTable[]>(`/outlets/${outletId}/tables`);

export const createOrder = (outletId: string, input: CreateOrderInput) =>
  backendApi<Order>(`/outlets/${outletId}/orders`, {
    method: "POST",
    body: JSON.stringify(input),
  });

export const listTaxRules = () => backendApi<TaxRule[]>("/tenants/current/tax-rules");

export const createTaxRule = (input: { name: string; cgstRatePercent: number; sgstRatePercent: number; isDefault?: boolean }) =>
  backendApi<TaxRule>("/tax-rules", { method: "POST", body: JSON.stringify(input) });

export const listServiceChargeRules = () => backendApi<ServiceChargeRule[]>("/tenants/current/service-charge-rules");

export const createServiceChargeRule = (input: { name: string; ratePercent: number; isDefault?: boolean }) =>
  backendApi<ServiceChargeRule>("/service-charge-rules", { method: "POST", body: JSON.stringify(input) });

export const listBills = (outletId: string) => backendApi<Bill[]>(`/outlets/${outletId}/bills`);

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
