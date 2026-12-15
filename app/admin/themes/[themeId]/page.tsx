"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Check, Lock } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ThemePreviewPane } from "@/components/themes/ThemePreviewPane";
import { Button } from "@/components/ui/button";
import { THEME_PACKAGES } from "@/themes";
import type { ThemeLibrary, ThemeLibraryEntry } from "@/lib/theme-plans";
import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

export default function ThemeDetailPage() {
  const params = useParams<{ themeId: string }>();
  const pkg = THEME_PACKAGES.find((p) => p.manifest.id === params.themeId);
  const [theme, setTheme] = useState<ThemeLibraryEntry | null>(null);
  const [locked, setLocked] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = () =>
    fetch("/api/themes")
      .then((r) => r.json())
      .then((body: { success?: boolean; data?: ThemeLibrary }) => {
        const found = body.data?.themes.find((t) => t.themeId === params.themeId);
        if (body.success && found) setTheme(found);
        setLocked(Boolean(body.data?.locked));
      })
      .catch(() => {});

  useEffect(() => {
    void load();
  }, [params.themeId]);

  const useTheme = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/themes/select", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ themeId: params.themeId }) });
      const body = (await res.json().catch(() => null)) as { success?: boolean; error?: { code?: string; message: string } } | null;
      if (!res.ok || !body?.success) {
        if (body?.error?.code === "THEME_LOCKED") setLocked(true);
        throw new Error(body?.error?.message ?? "Couldn't select this theme.");
      }
      toast.success(`Now using ${pkg?.manifest.name}`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't select this theme.");
    } finally {
      setSaving(false);
    }
  };

  if (!pkg) {
    return (
      <AppShell section="Website Themes">
        <PlaceholderPage eyebrow="Online Presence" title="Theme not found" description="This theme isn't installed in this build." />
      </AppShell>
    );
  }

  return (
    <AppShell section="Website Themes">
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <Link href="/admin/themes" className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" />
          All themes
        </Link>

        <PageHeader eyebrow={pkg.manifest.category} title={pkg.manifest.name} description={pkg.manifest.description} actions={[]} />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
          <span className="text-[12px] text-muted-foreground">v{pkg.manifest.version}</span>
          {theme?.current ? (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-success">
              <Check className="h-4 w-4" /> This is your live website theme
            </span>
          ) : locked ? (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground">
              <Lock className="h-3.5 w-3.5" /> Locked
            </span>
          ) : (
            <Button onClick={useTheme} disabled={saving}>
              {saving ? "Saving…" : "Use this theme"}
            </Button>
          )}
        </div>

        {locked && !theme?.current && (
          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-muted px-4 py-3 text-[12.5px] text-muted-foreground">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>Your website&apos;s public URL has already been generated, so the theme is locked and can&apos;t be changed.</span>
          </div>
        )}

        <ThemePreviewPane theme={{ manifest: pkg.manifest, config: pkg.config, source: "package", registeredAt: "", updatedAt: "" }} />
      </div>
    </AppShell>
  );
}
