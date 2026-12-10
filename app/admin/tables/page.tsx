"use client";

// Floor Plan — tables by area with live status. "Occupied" comes from open dine-in orders on
// the table (orycms/lib/tables.ts), so it updates itself as QR orders come in and get served;
// staff only mark reserved / cleaning (Pro+, per the Notion "Table/floor map — Basic / ✓" row).
// Table count is capped per plan (limits table: 15 / 40 / 100 / Custom), enforced in /api/tables.

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Plus, QrCode, RefreshCw, Trash2, Users } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn, formatCurrency } from "@/lib/utils";
import { api } from "@/lib/client-api";
import { TABLE_STATUS_STYLE, type TablesResponse } from "@/lib/tables-client";
import type { DiningTable, StaffTableStatus } from "@/lib/tables";

const POLL_MS = 10_000;
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

export default function FloorPlanPage() {
  const [data, setData] = useState<TablesResponse | null>(null);
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = async (manual = false) => {
    try {
      setData(await api<TablesResponse>("/api/tables"));
    } catch (err) {
      if (manual || !data) toast.error(err instanceof Error ? err.message : "Couldn't load tables.");
    }
  };

  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mutate = async (url: string, method: string, body?: unknown) => {
    try {
      const res = await api<{ tables: DiningTable[] }>(url, { method, body: body ? JSON.stringify(body) : undefined });
      setData((d) => (d ? { ...d, tables: res.tables } : d));
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save.");
      return false;
    }
  };

  const tables = data?.tables ?? [];
  const areas = Array.from(new Set(tables.map((t) => t.area)));
  const selected = tables.find((t) => t.id === selectedId) ?? null;
  const counts = (Object.keys(TABLE_STATUS_STYLE) as DiningTable["status"][]).map((s) => ({ s, n: tables.filter((t) => t.status === s).length }));
  const atLimit = data?.limit !== null && data !== null && tables.length >= (data.limit ?? Infinity);

  return (
    <AppShell section="Floor Plan">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="Tables & Floor"
          title="Floor Plan"
          description="Live table status. Tables turn occupied automatically when a QR or dine-in order comes in."
          actions={[
            { label: "Refresh", icon: RefreshCw, onClick: () => load(true) },
            { label: "Add table", icon: Plus, onClick: () => (atLimit ? toast.error(`Your plan includes up to ${data?.limit} tables.`) : setAdding(true)) },
          ]}
        />

        {!data ? (
          <div className="h-72 animate-pulse rounded-xl border border-border bg-surface-muted" />
        ) : tables.length === 0 ? (
          <EmptyState
            title="Set up your floor"
            detail="Add each table with a short label (like 12 or T-4) — the same label goes on its QR code, so orders from that table show up here."
            action={<Button onClick={() => setAdding(true)}>Add your first table</Button>}
          />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted-foreground">
              {counts.map(({ s, n }) => (
                <span key={s} className="inline-flex items-center gap-1.5">
                  <span className={cn("h-2 w-2 rounded-full", TABLE_STATUS_STYLE[s].dot)} />
                  {TABLE_STATUS_STYLE[s].label} <span className="font-semibold text-foreground num">{n}</span>
                </span>
              ))}
              {data.limit !== null && (
                <span className="ml-auto">
                  {tables.length} of {data.limit} tables on your plan
                </span>
              )}
            </div>

            {areas.map((area) => (
              <section key={area}>
                <h2 className="mb-2.5 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{area}</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                  {tables
                    .filter((t) => t.area === area)
                    .map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setSelectedId(t.id)}
                        className={cn("rounded-xl border p-3 text-left transition-shadow hover:shadow-sm", TABLE_STATUS_STYLE[t.status].tile)}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[18px] font-semibold num">{t.label}</span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Users className="h-3 w-3" />
                            {t.seats}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-[11.5px] font-medium">
                          <span className={cn("h-1.5 w-1.5 rounded-full", TABLE_STATUS_STYLE[t.status].dot)} />
                          {TABLE_STATUS_STYLE[t.status].label}
                        </div>
                        <div className="mt-1 truncate text-[11px] text-muted-foreground">
                          {t.session
                            ? `${t.session.orderCount} order${t.session.orderCount === 1 ? "" : "s"} · ${formatCurrency(t.session.total)}`
                            : t.nextReservation
                              ? `${t.nextReservation.customerName} at ${time(t.nextReservation.at)}`
                              : " "}
                        </div>
                      </button>
                    ))}
                </div>
              </section>
            ))}
          </>
        )}
      </div>

      <AddTableDialog open={adding} onOpenChange={setAdding} areas={areas} onAdd={(input) => mutate("/api/tables", "POST", input)} />

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelectedId(null)}>
        <SheetContent className="w-full sm:max-w-[400px]">
          {selected && data && (
            <TablePanel
              key={selected.id}
              table={selected}
              floorPlan={data.floorPlan}
              onStatus={(status) => mutate(`/api/tables/${selected.id}`, "PATCH", { status })}
              onSave={(patch) => mutate(`/api/tables/${selected.id}`, "PATCH", patch)}
              onDelete={async () => {
                if (!confirm(`Delete table ${selected.label}? Its QR code will stop marking orders to a table.`)) return;
                if (await mutate(`/api/tables/${selected.id}`, "DELETE")) setSelectedId(null);
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}

function AddTableDialog({
  open,
  onOpenChange,
  areas,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  areas: string[];
  onAdd: (input: { label: string; seats: number; area: string }) => Promise<boolean>;
}) {
  const [label, setLabel] = useState("");
  const [seats, setSeats] = useState("4");
  const [area, setArea] = useState("Main");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const okay = await onAdd({ label: label.trim(), seats: Number(seats), area: area.trim() || "Main" });
    setSaving(false);
    if (okay) {
      toast.success(`Table ${label.trim()} added`);
      setLabel("");
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Add a table</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="t-label">Table label</Label>
            <Input id="t-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="12, T-4, Patio 2" maxLength={20} required autoFocus />
            <p className="text-[11px] text-muted-foreground">Printed on the table&apos;s QR code and shown on its orders.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="t-seats">Seats</Label>
              <Input id="t-seats" type="number" min={1} max={50} value={seats} onChange={(e) => setSeats(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-area">Area</Label>
              <Input id="t-area" list="t-areas" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Main" maxLength={40} />
              <datalist id="t-areas">
                {areas.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={saving || !label.trim()}>
              {saving ? "Adding…" : "Add table"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TablePanel({
  table,
  floorPlan,
  onStatus,
  onSave,
  onDelete,
}: {
  table: DiningTable;
  floorPlan: "basic" | "full";
  onStatus: (s: StaffTableStatus) => void;
  onSave: (patch: { label: string; seats: number; area: string }) => Promise<boolean>;
  onDelete: () => void;
}) {
  const [label, setLabel] = useState(table.label);
  const [seats, setSeats] = useState(String(table.seats));
  const [area, setArea] = useState(table.area);
  const dirty = label !== table.label || Number(seats) !== table.seats || area !== table.area;

  return (
    <div className="space-y-5">
      <SheetHeader>
        <SheetTitle>Table {table.label}</SheetTitle>
      </SheetHeader>

      <div className={cn("rounded-lg border p-3", TABLE_STATUS_STYLE[table.status].tile)}>
        <div className="flex items-center gap-1.5 text-[13px] font-semibold">
          <span className={cn("h-2 w-2 rounded-full", TABLE_STATUS_STYLE[table.status].dot)} />
          {TABLE_STATUS_STYLE[table.status].label}
        </div>
        {table.session && (
          <p className="mt-1 text-[12px] text-muted-foreground">
            {table.session.orderCount} order{table.session.orderCount === 1 ? "" : "s"} ·{" "}
            {formatCurrency(table.session.total)} · since {time(table.session.openedAt)}.{" "}
            <Link href="/admin/orders" className="font-medium text-foreground underline underline-offset-2">
              View order
            </Link>
          </p>
        )}
        {table.nextReservation && (
          <p className="mt-1 text-[12px] text-muted-foreground">
            Booked: {table.nextReservation.customerName}, {table.nextReservation.partySize} guests at {time(table.nextReservation.at)}
          </p>
        )}
      </div>

      {table.status !== "occupied" && (
        <div className="space-y-2">
          <div className="text-[12px] font-medium">Set status</div>
          {floorPlan === "full" ? (
            <div className="grid grid-cols-3 gap-2">
              {(["free", "reserved", "cleaning"] as StaffTableStatus[]).map((s) => (
                <Button key={s} variant={table.status === s ? "default" : "outline"} className="h-8 text-[12px]" onClick={() => onStatus(s)}>
                  {TABLE_STATUS_STYLE[s].label}
                </Button>
              ))}
            </div>
          ) : (
            <p className="text-[12px] text-muted-foreground">
              Marking tables reserved or cleaning is on Pro and above.{" "}
              <Link href="/admin/settings#plan" className="font-medium text-foreground underline underline-offset-2">
                Compare plans
              </Link>
            </p>
          )}
        </div>
      )}

      <form
        className="space-y-3 border-t border-border pt-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await onSave({ label: label.trim(), seats: Number(seats), area: area.trim() })) toast.success("Table updated");
        }}
      >
        <div className="text-[12px] font-medium">Details</div>
        <div className="grid grid-cols-3 gap-2">
          <Input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={20} aria-label="Label" />
          <Input type="number" min={1} max={50} value={seats} onChange={(e) => setSeats(e.target.value)} aria-label="Seats" />
          <Input value={area} onChange={(e) => setArea(e.target.value)} maxLength={40} aria-label="Area" />
        </div>
        {label !== table.label && <p className="text-[11px] text-amber-700">Changing the label means reprinting this table&apos;s QR code.</p>}
        <div className="flex items-center justify-between">
          <Link href="/admin/qr-ordering" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground">
            <QrCode className="h-3.5 w-3.5" /> QR code
          </Link>
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="h-8 text-[12px]" onClick={onDelete}>
              <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
            </Button>
            <Button type="submit" className="h-8 text-[12px]" disabled={!dirty}>
              Save
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
