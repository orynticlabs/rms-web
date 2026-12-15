// The dedicated, themed storefront. Resolves the slug to a tenant (orycms/lib/storefront.ts —
// that table has no RLS, see its migration's header comment for why), then renders their theme
// as auto-configured by orycms/lib/storefront-config.ts#resolveStorefront: theme package
// defaults + live business profile + live menu, read from the backend on every request.

import { notFound, unstable_rethrow } from "next/navigation";
import { getSiteBySlug } from "@/lib/storefront";
import { resolveStorefront } from "@/lib/storefront-config";
import { StorefrontView } from "./StorefrontView";

export const dynamic = "force-dynamic";

export default async function StorefrontPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  // A transient DB error here previously crashed straight to Next's generic unstyled error page —
  // no error.tsx exists for this route, so this degrades to the same "not found" treatment as a
  // genuinely missing slug instead, rather than exposing an unhandled exception to a visitor.
  let site: Awaited<ReturnType<typeof getSiteBySlug>>;
  let storefront: Awaited<ReturnType<typeof resolveStorefront>>;
  try {
    site = await getSiteBySlug(slug);
    if (!site || site.status !== "ready") notFound();
    storefront = await resolveStorefront(site.tenantId, site.themeId);
  } catch (err) {
    unstable_rethrow(err); // re-throws notFound()/redirect()'s own internal errors unchanged
    console.error(`Couldn't resolve storefront for slug "${slug}":`, err);
    notFound();
  }
  if (!storefront) notFound();

  return (
    <StorefrontView config={storefront.config} registryKey={storefront.registryKey} orderUrl={`/menu/${site.tenantId}`} />
  );
}
