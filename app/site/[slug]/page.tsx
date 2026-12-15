// The dedicated, themed storefront. The one backend resolves the slug to its outlet
// (GET /public/sites/:slug — only "ready" sites), and orycms/lib/storefront-config.ts#resolveStorefront
// dresses the outlet's theme with its live business details + live menu, on every request.

import { notFound } from "next/navigation";
import { getPublicSite } from "@/lib/public-api";
import { resolveStorefront } from "@/lib/storefront-config";
import { StorefrontView } from "./StorefrontView";

export const dynamic = "force-dynamic";

export default async function StorefrontPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const payload = await getPublicSite(slug);
  if (!payload) notFound();
  const storefront = resolveStorefront(payload);
  if (!storefront) notFound();

  return <StorefrontView config={storefront.config} registryKey={storefront.registryKey} orderUrl={`/menu/${payload.outlet.id}`} />;
}
