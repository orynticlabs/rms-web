"use client";

// Website Themes against restaurant-cafe-backend's new theme-selection endpoint. Theme CONTENT
// is unchanged — the same real local package library (orycms/themes) the old /admin/themes
// screen already uses, never stored in any backend. This screen only records which one an outlet
// has picked, now via rms-server's Outlet.themeId instead of POST /api/themes/select.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Palette, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { packageThemes } from "@/themes";
import { listOutlets, selectTheme, type Outlet } from "@/lib/pos-api";

export default function ThemesPage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selecting, setSelecting] = useState<string | null>(null);
  const themes = packageThemes();

  useEffect(() => {
    void (async () => {
      try {
        const outlets = await listOutlets();
        if (outlets.length === 0) {
          setError("No outlets found for this tenant yet.");
          return;
        }
        setOutlet(outlets.find((o) => o.isDefault) ?? outlets[0]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
      }
    })();
  }, []);

  const handleSelect = async (themeId: string) => {
    if (!outlet) return;
    setSelecting(themeId);
    try {
      const updated = await selectTheme(outlet.id, themeId);
      setOutlet(updated);
      toast.success("Theme selected");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't select this theme.");
    } finally {
      setSelecting(null);
    }
  };

  if (error) {
    return (
      <AppShell section="Website Themes">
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
    <AppShell section="Website Themes">
      <div className="mx-auto max-w-[1200px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow="Online Presence" title="Website Themes" description="Pick the look of your public storefront." />

        {!outlet ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-48 animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {themes.map((t) => {
              const active = outlet.themeId === t.manifest.id;
              return (
                <div key={t.manifest.id} className={cn("rounded-xl border bg-surface p-4", active ? "border-foreground" : "border-border")}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-border bg-surface-muted">
                      <Palette className="h-4 w-4 text-muted-foreground" />
                    </div>
                    {active && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10.5px] font-semibold text-success">
                        <Check className="h-3 w-3" /> Active
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 text-[13.5px] font-semibold">{t.manifest.name}</div>
                  <p className="mt-0.5 line-clamp-2 text-[11.5px] text-muted-foreground">{t.manifest.description}</p>
                  <Button
                    size="sm"
                    variant={active ? "outline" : "default"}
                    className="mt-3 w-full"
                    disabled={active || selecting === t.manifest.id}
                    onClick={() => handleSelect(t.manifest.id)}
                  >
                    {active ? "Selected" : selecting === t.manifest.id ? "Selecting…" : "Use this theme"}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
