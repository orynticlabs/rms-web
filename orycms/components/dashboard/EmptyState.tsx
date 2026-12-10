/** Empty state for a module with no data yet. */
export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface/30 px-8 py-14 text-center">
      <div className="text-[13.5px] font-medium">{title}</div>
      <p className="mx-auto mt-1 max-w-md text-[12px] leading-relaxed text-muted-foreground">{detail}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
