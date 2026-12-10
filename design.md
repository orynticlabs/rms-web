# Page layout convention

One rule, so every new `app/admin/<x>/page.tsx` looks consistent with the rest of the app and
doesn't leave a big empty gap down the left/right sides on a normal desktop window.

## The root container

Every admin page's root content wrapper (the direct child of `<AppShell>`) must be:

```tsx
<AppShell section="...">
  <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
    {/* page content */}
  </div>
</AppShell>
```

This is exactly what Overview uses (`orycms/components/dashboard/Dashboard.tsx`). `max-w-[1400px]`
is wide enough to actually fill a normal desktop window — it only centers with visible side gaps
on very wide monitors, the same way Overview, Menu Items, Tables, Website Themes and Settings
already behave.

## Don't go narrower by default

A new page defaults to `max-w-[1400px]`, matching Overview — not a narrower width like
`max-w-[760px]` or `max-w-[1000px]` just because the content happens to be short today. A narrower
root container reads as a visible, unintentional gap next to every other page in the sidebar nav,
even if the content inside doesn't yet stretch that wide.

The only standing exception is a standalone flow with no sidebar chrome at all, like
`app/admin/login` — everything that renders inside `<AppShell>` uses `max-w-[1400px]`, full stop.
If a page looks sparse at that width, that's a content/layout problem to solve inside the
container (center a card, add columns, add an empty state), not a reason to shrink the container
itself.

## Checklist for a new page

1. Root wrapper is `mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8` unless it's genuinely a narrow
   single-form page (see above).
2. Build the UI first with mock/static data per `AGENTS.md` "Build order" before touching any
   backend/DB.
3. Reuse `PageHeader` / `EmptyState` / `PlaceholderPage` from `orycms/components/dashboard` and
   the `orycms/components/ui` kit rather than hand-rolling new primitives.
