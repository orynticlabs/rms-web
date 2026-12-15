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

## No exceptions, no narrower default

Every page that renders inside `<AppShell>` uses `max-w-[1400px]`. Full stop — not "unless it's a
short page" or "unless it's a single-form editor." That exact loophole is why this drifted in the
first place: Categories (760px), the menu item editor (900px), Orders (1000px), Feedback (800px)
and a dozen others were each narrowed one at a time because each one individually "looked like a
narrow page" to whoever built it, and the result was a sidebar where every other page had a
visibly different side gap. A narrower root container is a visible, unintentional gap next to
every other page in the nav, even if the content inside doesn't yet stretch that wide — and the
only ones who'll check "does my page have the one approved exception" are future readers of this
file, which defeats having a rule at all.

If a page looks sparse at 1400px, that's a content/layout problem to solve **inside** the
container — center a card, add columns, add an empty state, add a sidebar aside — never a reason
to shrink the container itself. The one real exception is a standalone flow with no sidebar chrome
at all, like `app/admin/login`, which isn't inside `<AppShell>` to begin with.

## Checklist for a new page

1. Root wrapper is exactly `mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8`. No narrower value, ever,
   for anything rendered inside `<AppShell>`.
2. Build the UI first with mock/static data per `AGENTS.md` "Build order" before touching any
   backend/DB.
3. Reuse `PageHeader` / `EmptyState` / `PlaceholderPage` from `orycms/components/dashboard` and
   the `orycms/components/ui` kit rather than hand-rolling new primitives.
