// Public, unauthenticated storefront menu — live menu data + ordering. Server-rendered
// directly from restaurant_cafe_management_os (no API route needed, this already runs
// server-side); the cart/checkout (PublicMenu) is client-side and posts to
// app/api/public/orders. `tenantId` in the URL is a local users.id, not a secret —
// menu/business name are public-facing by design, same as any restaurant's public menu page.
//
// Dressed in the tenant's own OryCMS theme (orycms/lib/menu-brand.ts) — same colours, fonts,
// logo, hours and contact as their website (app/site/[slug]), which links here to order. Shared
// from the admin Menu page's "Share menu" dialog (QR code + link) and from QR Ordering.

import { getBusinessProfile, type BusinessProfileWithLogo } from "@/lib/business-profile";
import { listPublicMenuItems, type MenuItem } from "@/lib/menu";
import { cacheGet, cacheSet, publicMenuCacheKey } from "@/lib/cache";
import { getMenuBrand } from "@/lib/menu-brand";
import { notFound } from "next/navigation";
import { recordScan, resolveQr, QR_TOKEN_RE } from "@/lib/table-qr";
import { PublicMenu, type TableContext } from "./PublicMenu";

type PublicMenuItem = Omit<MenuItem, "ingredients">;
interface PublicMenuPayload {
  profile: BusinessProfileWithLogo | null;
  items: PublicMenuItem[];
}

// This page gets real public traffic (every visitor to the menu, not just the signed-in
// tenant), unlike the rest of the app — cache the combined read for a short window. Every write
// path that could change this (menu items, categories, business profile) invalidates the same
// key, so this is "slightly stale for up to 30s", never "wrong after an edit forever".
const CACHE_TTL_SECONDS = 30;

export const dynamic = "force-dynamic";

export default async function PublicMenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ table?: string; qr?: string }>;
}) {
  const { tenantId } = await params;
  const { table, qr } = await searchParams;

  const allowDineIn = true;

  // Which table the guest is at: a table QR code (?qr=<token>, current) or a bare label
  // (?table=<label>, links printed before QR codes existed). Resolved server-side.
  let tableCtx: TableContext | null = null;
  if (allowDineIn && qr && QR_TOKEN_RE.test(qr)) {
    const resolved = await resolveQr(tenantId, qr).catch(() => null);
    if (resolved) {
      tableCtx = { label: resolved.tableLabel, qrToken: qr, paused: !resolved.isActive };
      if (resolved.isActive) await recordScan(tenantId, resolved.qrId).catch(() => {});
    }
  } else if (allowDineIn && table && /^[A-Za-z0-9][A-Za-z0-9 -]{0,19}$/.test(table.trim())) {
    tableCtx = { label: table.trim(), qrToken: null, paused: false };
  }

  const cacheKey = publicMenuCacheKey(tenantId);
  const cached = await cacheGet<PublicMenuPayload>(cacheKey);

  const { profile, items: allItems } = cached ?? (await (async () => {
    const [profile, items] = await Promise.all([
      getBusinessProfile(tenantId).catch(() => null),
      listPublicMenuItems(tenantId).catch((): PublicMenuItem[] => []),
    ]);
    const payload: PublicMenuPayload = { profile, items };
    await cacheSet(cacheKey, payload, CACHE_TTL_SECONDS);
    return payload;
  })());
  const items = allItems;

  // No business profile → not a restaurant on this platform. 404 rather than a menu wearing the
  // default theme's sample café name.
  if (!profile?.businessName) notFound();
  const brand = await getMenuBrand(tenantId);
  if (!brand) notFound();

  return <PublicMenu brand={brand} items={items} tenantId={tenantId} allowDineIn={allowDineIn} table={tableCtx} />;
}
