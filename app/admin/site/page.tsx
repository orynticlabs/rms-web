"use client";

// "My Website" — generates the dedicated public URL (app/site/[slug]) for the outlet's selected
// theme, via the one backend (POST /outlets/:id/storefront). The slug comes from the business name.

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, Copy, ExternalLink, Globe, Loader2, Sparkles } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isThemeInstalled } from "@/themes";
import { getTenant, provisionStorefront, type Outlet } from "@/lib/pos-api";
import { defaultOutlet } from "@/lib/theme-plans";

interface AutoConfigDecision {
  label: string;
  detail: string;
  source: "business-profile" | "menu";
}

interface SiteStatus {
  site: { slug: string; status: "pending" | "ready" | "error"; themeId: string | null; errorMessage: string | null } | null;
  eligible: boolean;
  businessName: string;
  theme: { themeId: string; renderable: boolean } | null;
  nextSlug: string | null;
  decisions: AutoConfigDecision[];
}

const SOURCE_LABEL: Record<AutoConfigDecision["source"], string> = {
  "business-profile": "Business profile",
  menu: "Menu",
};

const slugify = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 34)
    .replace(/-+$/g, "") || "my-restaurant";

function decisionsFor(outlet: Outlet, businessName: string): AutoConfigDecision[] {
  const out: AutoConfigDecision[] = [];
  if (businessName) out.push({ label: "Brand name", detail: businessName, source: "business-profile" });
  if (outlet.businessLogoUrl) out.push({ label: "Logo", detail: "Your business logo", source: "business-profile" });
  if (outlet.phone) out.push({ label: "Contact phone", detail: outlet.phone, source: "business-profile" });
  if (outlet.address) out.push({ label: "Address", detail: outlet.address, source: "business-profile" });
  if (outlet.businessHours) out.push({ label: "Opening hours", detail: outlet.businessHours.split(/\n|;/)[0] ?? "", source: "business-profile" });
  out.push({ label: "Menu", detail: "Every available item in your Catalog, live", source: "menu" });
  return out;
}

async function loadStatus(): Promise<{ status: SiteStatus; outletId: string }> {
  const [outlet, tenant] = await Promise.all([defaultOutlet(), getTenant()]);
  if (!outlet) throw new Error("No outlet found for this restaurant.");
  const ready = outlet.storefrontStatus === "ready" && outlet.storefrontSlug;
  const theme = outlet.themeId ? { themeId: outlet.themeId, renderable: isThemeInstalled(outlet.themeId) } : null;
  return {
    outletId: outlet.id,
    status: {
      site: outlet.storefrontSlug
        ? { slug: outlet.storefrontSlug, status: ready ? "ready" : outlet.storefrontStatus, themeId: outlet.themeId, errorMessage: null }
        : null,
      eligible: Boolean(theme?.renderable && tenant.businessName),
      businessName: tenant.businessName,
      theme,
      nextSlug: outlet.storefrontSlug ?? slugify(tenant.businessName),
      decisions: decisionsFor(outlet, tenant.businessName),
    },
  };
}

/** Claims the slug, retrying with -2, -3, … if another restaurant already has it. */
async function claimSlug(outletId: string, base: string): Promise<Outlet> {
  for (let n = 1; n <= 20; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    try {
      return await provisionStorefront(outletId, { slug });
    } catch (err) {
      if ((err as { code?: string }).code !== "SLUG_TAKEN") throw err;
    }
  }
  throw new Error("Couldn't find a free website address — try renaming your business.");
}

const STEPS = ["Checking your theme", "Generating your link"];
const STEP_DISPLAY_MS = 650; // minimum time each step stays visible, so fast local DB calls still read as real progress

export default function SitePage() {
  const [status, setStatus] = useState<SiteStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [provisioning, setProvisioning] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  const [outletId, setOutletId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const loaded = await loadStatus();
      setOutletId(loaded.outletId);
      setStatus(loaded.status);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't load your website status.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleGenerate = async () => {
    setProvisioning(true);
    setError(null);
    setActiveStep(0);

    const stepTimer = new Promise<void>((resolve) => {
      let i = 0;
      const tick = () => {
        i += 1;
        if (i < STEPS.length) {
          setActiveStep(i);
          setTimeout(tick, STEP_DISPLAY_MS);
        } else {
          resolve();
        }
      };
      setTimeout(tick, STEP_DISPLAY_MS);
    });

    try {
      if (!outletId || !status?.nextSlug) throw new Error("Your website status hasn't loaded yet.");
      const [outlet] = await Promise.all([claimSlug(outletId, status.nextSlug), stepTimer]);
      await load();
      toast.success("Your website is live", { description: `/site/${outlet.storefrontSlug}` });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Couldn't generate your website.";
      setError(message);
      toast.error(message);
    } finally {
      setProvisioning(false);
      setActiveStep(-1);
    }
  };

  const copyLink = (slug: string) => {
    const url = `${window.location.origin}/site/${slug}`;
    navigator.clipboard.writeText(url).then(
      () => toast.success("Link copied"),
      () => toast.error("Couldn't copy — select and copy manually."),
    );
  };

  return (
    <AppShell section="My Website">
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <PageHeader eyebrow="Online Presence" title="My Website" description="Your selected theme, live at a dedicated URL customers can visit." />

        {loading ? (
          <div className="h-56 animate-pulse rounded-xl border border-border bg-surface-muted" />
        ) : provisioning ? (
          <ProvisioningCard activeStep={activeStep} />
        ) : status?.site?.status === "ready" ? (
          <ReadyCard slug={status.site.slug} onCopy={copyLink} onRegenerate={handleGenerate} />
        ) : (
          <SetupCard status={status} error={error} onGenerate={handleGenerate} />
        )}

        {!loading && !provisioning && status?.decisions && status.decisions.length > 0 && <AutoConfigCard decisions={status.decisions} />}
      </div>
    </AppShell>
  );
}

function ProvisioningCard({ activeStep }: { activeStep: number }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-8">
      <div className="mx-auto max-w-[360px] space-y-5">
        {STEPS.map((step, i) => {
          const done = i < activeStep;
          const active = i === activeStep;
          return (
            <div key={step} className="flex items-center gap-3">
              <div
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[11px] font-semibold transition-colors",
                  done ? "border-success bg-success/10 text-success" : active ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground",
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : active ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : i + 1}
              </div>
              <span className={cn("text-[13px]", active ? "font-medium text-foreground" : done ? "text-foreground" : "text-muted-foreground")}>{step}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SetupCard({ status, error, onGenerate }: { status: SiteStatus | null; error: string | null; onGenerate: () => void }) {
  const hasTheme = !!status?.theme?.renderable;
  const hasName = !!status?.businessName;
  const eligible = hasTheme && hasName;

  return (
    <div className="rounded-xl border border-border bg-surface p-6">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-brand-orange" />
        <h2 className="text-[14.5px] font-semibold">Set up your website</h2>
      </div>
      <p className="mt-1 text-[12.5px] text-muted-foreground">Two things first, then we'll generate your dedicated link automatically.</p>

      <div className="mt-4 space-y-2">
        <ChecklistRow
          done={hasName}
          label="Business name set"
          action={!hasName && <Link href="/admin/settings" className="text-[11.5px] font-medium text-foreground underline underline-offset-2">Add in Settings</Link>}
        />
        <ChecklistRow
          done={hasTheme}
          label={status?.theme ? (status.theme.renderable ? `Theme selected: ${status.theme.themeId}` : `Theme "${status.theme.themeId}" isn't available here`) : "No theme selected yet"}
          action={
            <Link href="/admin/themes" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-foreground underline underline-offset-2">
              {hasTheme ? "Change" : "Pick a theme"}
            </Link>
          }
        />
      </div>

      {error && <p className="mt-3 text-[12px] text-destructive">{error}</p>}

      <Button className="mt-5 w-full" onClick={onGenerate} disabled={!eligible}>
        <Globe className="mr-1.5 h-3.5 w-3.5" />
        Generate my website
      </Button>
      {!eligible && <p className="mt-2 text-center text-[11px] text-muted-foreground">Finish both steps above to enable this.</p>}
    </div>
  );
}

function ChecklistRow({ done, label, action }: { done: boolean; label: string; action: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
      <div className="flex items-center gap-2 min-w-0">
        <div className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full", done ? "bg-success/15 text-success" : "bg-surface-muted text-muted-foreground")}>
          {done && <Check className="h-3 w-3" />}
        </div>
        <span className="truncate text-[12.5px]">{label}</span>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  );
}

// Read-only explanation of what orycms/lib/storefront-config.ts#resolveStorefront did — the
// storefront is re-resolved on every request, so this list is always what customers see now.
function AutoConfigCard({ decisions }: { decisions: AutoConfigDecision[] }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-6">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-brand-orange" />
        <h2 className="text-[14px] font-semibold">Set up automatically</h2>
      </div>
      <p className="mt-1 text-[12px] text-muted-foreground">Your website fills itself from your business profile and menu. Edit those and the site updates on its own.</p>
      <ul className="mt-4 divide-y divide-border">
        {decisions.map((d) => (
          <li key={d.label} className="flex items-start justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <div className="text-[12.5px] font-medium">{d.label}</div>
              <div className="text-[11.5px] text-muted-foreground">{d.detail}</div>
            </div>
            <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10.5px] text-muted-foreground">{SOURCE_LABEL[d.source]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReadyCard({ slug, onCopy, onRegenerate }: { slug: string; onCopy: (slug: string) => void; onRegenerate: () => void }) {
  const [url, setUrl] = useState(`/site/${slug}`);
  useEffect(() => setUrl(`${window.location.origin}/site/${slug}`), [slug]);

  return (
    <div className="rounded-xl border border-success/30 bg-success/5 p-6">
      <div className="flex items-center gap-2">
        <div className="grid h-8 w-8 place-items-center rounded-full bg-success/15 text-success">
          <Check className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-[14.5px] font-semibold">Your website is live</h2>
          <p className="text-[12px] text-muted-foreground">Customers can visit this link right now.</p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5">
        <code className="min-w-0 flex-1 truncate text-[12.5px]">{url}</code>
        <button onClick={() => onCopy(slug)} className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground">
          <Copy className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={`/site/${slug}`} target="_blank" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-3 text-[12.5px] font-medium text-background hover:opacity-90">
          Visit storefront
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <Button variant="outline" onClick={onRegenerate}>
          Refresh theme
        </Button>
      </div>
    </div>
  );
}
