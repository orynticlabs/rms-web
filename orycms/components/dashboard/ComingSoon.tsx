import { Clock3 } from "lucide-react";
import { AppShell } from "./AppShell";
import { PageHeader } from "./PageHeader";

// One shared screen for modules that are planned but have no backend yet — shown instead of
// sample data, so nothing on screen ever looks real when it isn't.
export function ComingSoon({
  section,
  eyebrow,
  title,
  description,
  what,
}: {
  section: string;
  eyebrow: string;
  title: string;
  description: string;
  /** One sentence: what this module will let the restaurant do. */
  what: string;
}) {
  return (
    <AppShell section={section}>
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow={eyebrow} title={title} description={description} />
        <div className="rounded-xl border border-dashed border-border bg-surface/30 px-8 py-16 text-center">
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface">
            <Clock3 className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="mt-4 text-[14px] font-medium text-foreground">Coming soon</div>
          <p className="mx-auto mt-1.5 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">{what}</p>
        </div>
      </div>
    </AppShell>
  );
}
