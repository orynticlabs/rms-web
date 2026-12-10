// The dedicated, themed storefront. Resolves the slug to a tenant (orycms/lib/storefront.ts —
// that table has no RLS, see its migration's header comment for why), then renders their theme
// as auto-configured by orycms/lib/storefront-config.ts#resolveStorefront: theme package
// defaults + live business profile + live menu, read from the backend on every request.

import { notFound } from "next/navigation";
import { getSiteBySlug } from "@/lib/storefront";
import { resolveStorefront } from "@/lib/storefront-config";
import { StorefrontView } from "./StorefrontView";

export const dynamic = "force-dynamic";

export default async function StorefrontPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await getSiteBySlug(slug);
  if (!site || site.status !== "ready") notFound();

  const storefront = await resolveStorefront(site.tenantId, site.themeId);
  if (!storefront) notFound();

  return (
    <StorefrontView config={storefront.config} registryKey={storefront.registryKey} orderUrl={`/menu/${site.tenantId}`} />
  );
}
