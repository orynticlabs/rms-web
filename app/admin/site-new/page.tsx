"use client";

// My Website against restaurant-cafe-backend's new storefront-provisioning endpoint — records a
// slug + marks status ready, same shape as the old schema's storefront_sites table (now per-
// outlet). Deliberately does NOT render a public page at that slug: this backend has no public,
// no-auth surface to resolve slug -> outlet yet (same open item as the checklist's "public
// customer-facing routes" entry) — see AGENTS.md. This screen is the real, working admin half;
// the public /site/<slug> rendering route is separate, not-yet-built work, not something to fake
// here with mock rendering.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Globe, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listOutlets, provisionStorefront, type Outlet } from "@/lib/pos-api";
import { ApiError } from "@/lib/client-api";

export default function MyWebsitePage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [slug, setSlug] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const outlets = await listOutlets();
        if (outlets.length === 0) {
          setError("No outlets found for this tenant yet.");
          return;
        }
        const current = outlets.find((o) => o.isDefault) ?? outlets[0];
        setOutlet(current);
        setSlug(current.storefrontSlug ?? "");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
      }
    })();
  }, []);

  const handleProvision = async () => {
    if (!outlet) return;
    setSaving(true);
    try {
      const updated = await provisionStorefront(outlet.id, { slug });
      setOutlet(updated);
      toast.success("Website address saved");
    } catch (err) {
      if (err instanceof ApiError && err.code === "SLUG_TAKEN") {
        toast.error("This address is already taken — try another.");
      } else {
        toast.error(err instanceof Error ? err.message : "Couldn't save this address.");
      }
    } finally {
      setSaving(false);
    }
  };

  const siteUrl = outlet?.storefrontSlug && origin ? `${origin}/site/${outlet.storefrontSlug}` : null;

  const handleCopy = () => {
    if (!siteUrl) return;
    navigator.clipboard.writeText(siteUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  if (error) {
    return (
      <AppShell section="My Website">
        <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
          <div className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface">
            <Utensils className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-2 text-[13.5px] font-medium">{error}</p>
          <p className="max-w-sm text-[12.5px] text-muted-foreground">This screen talks to restaurant-cafe-backend directly — make sure it&apos;s running and that you&apos;re signed in.</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell section="My Website">
      <div className="mx-auto max-w-[640px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow="Online Presence" title="My Website" description="Give your business a dedicated public web address." />

        {!outlet ? (
          <div className="h-48 animate-pulse rounded-xl border border-border bg-surface-muted" />
        ) : (
          <div className="space-y-4 rounded-xl border border-border bg-surface p-5">
            <div className="flex items-center gap-2 text-[13px] font-semibold">
              <Globe className="h-4 w-4 text-muted-foreground" />
              Website address
            </div>

            <div className="space-y-1.5">
              <Label>Address</Label>
              <div className="flex items-center gap-1.5">
                <span className="text-[12.5px] text-muted-foreground">/site/</span>
                <Input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase())}
                  placeholder="your-business-name"
                  maxLength={40}
                />
              </div>
              <p className="text-[11px] text-muted-foreground">Lowercase letters, numbers, and hyphens only.</p>
            </div>

            <Button onClick={handleProvision} disabled={saving || !slug.trim()}>
              {saving ? "Saving…" : outlet.storefrontSlug ? "Update address" : "Publish"}
            </Button>

            {outlet.storefrontStatus === "ready" && siteUrl && (
              <div className="flex items-center justify-between rounded-lg border border-border bg-surface-muted p-3">
                <span className="truncate text-[12.5px] font-medium">{siteUrl}</span>
                <Button size="sm" variant="outline" onClick={handleCopy}>
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            )}

            <p className="rounded-lg border border-dashed border-border bg-surface-muted/50 p-3 text-[11.5px] text-muted-foreground">
              This saves your address and marks your site as published — the public page itself (what a visitor actually sees at this address) isn&apos;t
              built on the new backend yet.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
