import { cn } from "@/lib/utils";
import type { ThemeStatus } from "@/themes";

const STYLES: Record<ThemeStatus, string> = {
  published: "border-success/30 bg-success/10 text-success",
  draft: "border-amber-500/30 bg-amber-500/10 text-amber-700",
  archived: "border-border bg-surface-muted text-muted-foreground",
};

export function ThemeStatusBadge({ status, className }: { status: ThemeStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize", STYLES[status], className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function MockBadge({ className }: { className?: string }) {
  return (
    <span
      title="Stored in this browser only. Nothing is uploaded or saved to the server in this phase."
      className={cn("inline-flex items-center rounded-full border border-dashed border-brand-orange/50 bg-brand-orange/5 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-brand-orange", className)}
    >
      Mock
    </span>
  );
}
