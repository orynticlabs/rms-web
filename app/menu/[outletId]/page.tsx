// Public, unauthenticated menu + ordering for one outlet. Server-rendered from the one backend's
// public endpoints (GET /public/outlets/:id/menu); the cart/checkout (PublicMenu) posts orders to
// POST /public/outlets/:id/orders, which lands them straight in Orders/KDS. Dressed in the
// outlet's own theme (orycms/lib/menu-brand.ts) — same look as its website (app/site/[slug]).
//
// A table QR code opens this page as ?qr=<token>: the backend resolves the token to its table
// (and counts the scan), and dine-in orders from it open/join that table's session.

import { notFound } from "next/navigation";
import { getPublicMenu, resolvePublicQr, toPublicMenuItems } from "@/lib/public-api";
import { getMenuBrand } from "@/lib/menu-brand";
import { PublicMenu, type TableContext } from "./PublicMenu";

export const dynamic = "force-dynamic";

const QR_TOKEN_RE = /^[A-Za-z0-9_-]{8,128}$/;

export default async function PublicMenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ outletId: string }>;
  searchParams: Promise<{ qr?: string }>;
}) {
  const { outletId } = await params;
  const { qr } = await searchParams;

  const payload = await getPublicMenu(outletId);
  if (!payload?.outlet.businessName) notFound();
  const brand = getMenuBrand(payload);
  if (!brand) notFound();

  let tableCtx: TableContext | null = null;
  if (qr && QR_TOKEN_RE.test(qr)) {
    const resolved = await resolvePublicQr(qr);
    if (resolved && resolved.outletId === outletId) tableCtx = { label: resolved.table.label, qrToken: qr, paused: false };
  }

  return <PublicMenu brand={brand} items={toPublicMenuItems(payload)} outletId={outletId} allowDineIn table={tableCtx} />;
}
