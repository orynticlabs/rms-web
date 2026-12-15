"use client";

// Floor Plan against restaurant-cafe-backend's Module 01 backend (Floor/DiningArea/DiningTable/
// TableSession) — the fourth admin screen on the new backend after /admin/pos, /admin/billing,
// and /admin/kds. New route, not a replacement of /admin/tables: that page is real, working, and
// serving real old-schema data, with no migration path onto this backend's Floor/Table models yet
// (same "don't orphan real data" reasoning every new-backend screen so far has been built under).
//
// Scope: view floors/areas/tables with live status, seat guests (open a session), close a table,
// and create floors/areas/tables. Still deferred — rename/reposition an existing floor/area/
// table (no visual drag-and-drop canvas, positions stay at their DB defaults) and transfer/merge/
// split — same incremental discipline as KDS shipping ticket-display before station config.

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Armchair, Plus, QrCode, RotateCw, Users, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  listOutlets,
  listFloors,
  createFloor,
  listAreas,
  createArea,
  listTables,
  createTable,
  openTableSession,
  closeTableSession,
  getActiveSession,
  transferSession,
  mergeSession,
  splitSession,
  listQrCodes,
  createQrCode,
  regenerateQrCode,
  setQrActive,
  type Outlet,
  type Floor,
  type DiningArea,
  type DiningTable,
  type TableDisplayStatus,
  type TableSession,
  type TableQrCode,
} from "@/lib/pos-api";

const POLL_MS = 10_000;

const STATUS_STYLE: Record<TableDisplayStatus, string> = {
  available: "border-border bg-surface text-muted-foreground",
  occupied: "border-brand-orange/40 bg-brand-orange/10 text-brand-orange",
  bill_requested: "border-amber-500/40 bg-amber-500/10 text-amber-700",
  payment_pending: "border-amber-500/40 bg-amber-500/10 text-amber-700",
  reserved: "border-violet-500/40 bg-violet-500/10 text-violet-700",
  cleaning: "border-sky-500/40 bg-sky-500/10 text-sky-700",
  out_of_service: "border-destructive/40 bg-destructive/10 text-destructive",
};
const STATUS_LABEL: Record<TableDisplayStatus, string> = {
  available: "Available",
  occupied: "Occupied",
  bill_requested: "Bill requested",
  payment_pending: "Payment pending",
  reserved: "Reserved",
  cleaning: "Cleaning",
  out_of_service: "Out of service",
};

interface AreaWithTables extends DiningArea {
  tables: DiningTable[];
}

export default function FloorPlanPage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [activeFloorId, setActiveFloorId] = useState<string | null>(null);
  const [areas, setAreas] = useState<AreaWithTables[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<DiningTable | null>(null);
  const [guestCount, setGuestCount] = useState("2");
  const [busy, setBusy] = useState(false);

  const [addFloorOpen, setAddFloorOpen] = useState(false);
  const [newFloorName, setNewFloorName] = useState("");
  const [addAreaOpen, setAddAreaOpen] = useState(false);
  const [newAreaName, setNewAreaName] = useState("");
  const [addTableArea, setAddTableArea] = useState<AreaWithTables | null>(null);
  const [newTableLabel, setNewTableLabel] = useState("");
  const [newTableSeats, setNewTableSeats] = useState("4");

  const [sessionDetail, setSessionDetail] = useState<TableSession | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [mergeTargets, setMergeTargets] = useState<Set<string>>(new Set());
  const [qrCodes, setQrCodes] = useState<TableQrCode[] | null>(null);
  const [qrBusy, setQrBusy] = useState(false);

  const loadFloorTables = async (outletId: string, floorId: string) => {
    try {
      const [fetchedAreas, fetchedTables] = await Promise.all([listAreas(outletId, floorId), listTables(outletId)]);
      setAreas(fetchedAreas.map((a) => ({ ...a, tables: fetchedTables.filter((t) => t.areaId === a.id) })));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't load tables.");
    }
  };

  useEffect(() => {
    void (async () => {
      try {
        const fetchedOutlets = await listOutlets();
        if (fetchedOutlets.length === 0) {
          setError("No outlets found for this tenant yet.");
          return;
        }
        const current = fetchedOutlets.find((o) => o.isDefault) ?? fetchedOutlets[0];
        setOutlets(fetchedOutlets);
        setOutlet(current);

        const fetchedFloors = await listFloors(current.id);
        setFloors(fetchedFloors);
        const firstFloor = fetchedFloors[0];
        if (firstFloor) {
          setActiveFloorId(firstFloor.id);
          await loadFloorTables(current.id, firstFloor.id);
        } else {
          setAreas([]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
      }
    })();
  }, []);

  useEffect(() => {
    if (!outlet || !activeFloorId) return;
    const poll = setInterval(() => void loadFloorTables(outlet.id, activeFloorId), POLL_MS);
    return () => clearInterval(poll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outlet?.id, activeFloorId]);

  const switchFloor = async (floorId: string) => {
    if (!outlet) return;
    setActiveFloorId(floorId);
    setAreas(null);
    await loadFloorTables(outlet.id, floorId);
  };

  const allTables = (areas ?? []).flatMap((a) => a.tables);
  const tableById = new Map(allTables.map((t) => [t.id, t]));
  const availableTables = allTables.filter((t) => t.displayStatus === "available");

  const handleTableClick = (table: DiningTable) => {
    setSelected(table);
    setGuestCount(String(table.activeSession?.guestCount ?? 2));
    setSessionDetail(null);
    setQrCodes(null);
    if (!outlet) return;
    if (table.activeSession) {
      getActiveSession(outlet.id, table.id)
        .then(setSessionDetail)
        .catch(() => {});
    }
    listQrCodes(outlet.id, table.id)
      .then(setQrCodes)
      .catch(() => setQrCodes([]));
  };

  const handleGenerateQr = async () => {
    if (!outlet || !selected) return;
    setQrBusy(true);
    try {
      const qr = await createQrCode(outlet.id, selected.id);
      setQrCodes((prev) => [...(prev ?? []), qr]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't generate a QR code.");
    } finally {
      setQrBusy(false);
    }
  };

  const handleRegenerateQr = async (qr: TableQrCode) => {
    if (!outlet) return;
    if (!confirm("Regenerate this QR code? The old printed code will stop working.")) return;
    setQrBusy(true);
    try {
      const updated = await regenerateQrCode(outlet.id, qr.id);
      setQrCodes((prev) => (prev ?? []).map((q) => (q.id === qr.id ? updated : q)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't regenerate this QR code.");
    } finally {
      setQrBusy(false);
    }
  };

  const handleToggleQr = async (qr: TableQrCode, isActive: boolean) => {
    if (!outlet) return;
    setQrCodes((prev) => (prev ?? []).map((q) => (q.id === qr.id ? { ...q, isActive } : q)));
    try {
      await setQrActive(outlet.id, qr.id, isActive);
    } catch {
      toast.error("Couldn't update this QR code.");
      setQrCodes((prev) => (prev ?? []).map((q) => (q.id === qr.id ? { ...q, isActive: !isActive } : q)));
    }
  };

  const handleSeatGuests = async () => {
    if (!outlet || !selected) return;
    setBusy(true);
    try {
      await openTableSession(outlet.id, selected.id, { guestCount: Number(guestCount) || undefined });
      toast.success(`Table ${selected.label} seated`);
      setSelected(null);
      await loadFloorTables(outlet.id, activeFloorId!);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't seat guests.");
    } finally {
      setBusy(false);
    }
  };

  const handleCloseTable = async () => {
    if (!outlet || !selected?.activeSession) return;
    if (!confirm(`Close table ${selected.label}? This frees it without creating a bill.`)) return;
    setBusy(true);
    try {
      await closeTableSession(outlet.id, selected.activeSession.id);
      toast.success(`Table ${selected.label} closed`);
      setSelected(null);
      await loadFloorTables(outlet.id, activeFloorId!);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't close this table.");
    } finally {
      setBusy(false);
    }
  };

  const handleTransfer = async (toTableId: string) => {
    if (!outlet || !selected?.activeSession || !activeFloorId) return;
    setBusy(true);
    try {
      await transferSession(outlet.id, selected.activeSession.id, toTableId);
      toast.success(`Moved to table ${tableById.get(toTableId)?.label}`);
      setTransferOpen(false);
      setSelected(null);
      await loadFloorTables(outlet.id, activeFloorId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't transfer this table.");
    } finally {
      setBusy(false);
    }
  };

  const handleMerge = async () => {
    if (!outlet || !selected?.activeSession || !activeFloorId || mergeTargets.size === 0) return;
    setBusy(true);
    try {
      await mergeSession(outlet.id, selected.activeSession.id, [...mergeTargets]);
      toast.success(`Merged ${mergeTargets.size} table${mergeTargets.size > 1 ? "s" : ""} into ${selected.label}`);
      setMergeOpen(false);
      setMergeTargets(new Set());
      setSelected(null);
      await loadFloorTables(outlet.id, activeFloorId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't merge these tables.");
    } finally {
      setBusy(false);
    }
  };

  const handleSplit = async (tableId: string) => {
    if (!outlet || !selected?.activeSession || !activeFloorId) return;
    setBusy(true);
    try {
      await splitSession(outlet.id, selected.activeSession.id, tableId);
      toast.success(`Split table ${tableById.get(tableId)?.label} back out`);
      setSelected(null);
      await loadFloorTables(outlet.id, activeFloorId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't split this table.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddFloor = async () => {
    if (!outlet || !newFloorName.trim()) return;
    setBusy(true);
    try {
      const floor = await createFloor(outlet.id, { name: newFloorName.trim() });
      setFloors((prev) => [...prev, floor]);
      setAddFloorOpen(false);
      setNewFloorName("");
      setActiveFloorId(floor.id);
      await loadFloorTables(outlet.id, floor.id);
      toast.success(`Floor "${floor.name}" added`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add this floor.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddArea = async () => {
    if (!outlet || !activeFloorId || !newAreaName.trim()) return;
    setBusy(true);
    try {
      await createArea(outlet.id, activeFloorId, { name: newAreaName.trim() });
      setAddAreaOpen(false);
      setNewAreaName("");
      await loadFloorTables(outlet.id, activeFloorId);
      toast.success(`Area "${newAreaName.trim()}" added`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add this area.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddTable = async () => {
    if (!outlet || !addTableArea || !newTableLabel.trim() || !activeFloorId) return;
    setBusy(true);
    try {
      await createTable(outlet.id, { areaId: addTableArea.id, label: newTableLabel.trim(), seats: Number(newTableSeats) || undefined });
      setAddTableArea(null);
      setNewTableLabel("");
      setNewTableSeats("4");
      await loadFloorTables(outlet.id, activeFloorId);
      toast.success(`Table "${newTableLabel.trim()}" added`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add this table.");
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <AppShell section="Floor Plan">
        <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
          <div className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface">
            <Utensils className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-2 text-[13.5px] font-medium">{error}</p>
          <p className="max-w-sm text-[12.5px] text-muted-foreground">Make sure the backend is running and that you&apos;re signed in.</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell section="Floor Plan">
      <div className="mx-auto max-w-[1400px] space-y-5 p-6 lg:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <PageHeader eyebrow="Service" title="Floor Plan" description={outlet ? `Live table status for ${outlet.name}.` : undefined} />
          <div className="flex items-center gap-2">
            {floors.length > 0 && (
              <div className="flex gap-1.5 rounded-lg border border-border bg-surface-muted p-1">
                {floors.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => void switchFloor(f.id)}
                    className={cn("h-8 rounded-md px-3 text-[12.5px] font-medium", activeFloorId === f.id ? "bg-surface shadow-xs" : "text-muted-foreground")}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            )}
            <Button size="sm" variant="outline" onClick={() => setAddFloorOpen(true)}>
              <Plus className="mr-1 h-3.5 w-3.5" />
              Floor
            </Button>
            {activeFloorId && (
              <Button size="sm" variant="outline" onClick={() => setAddAreaOpen(true)}>
                <Plus className="mr-1 h-3.5 w-3.5" />
                Area
              </Button>
            )}
          </div>
        </div>

        {areas === null ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : floors.length === 0 ? (
          <EmptyState
            title="No floors set up yet"
            detail="Add a floor to get started — then an area, then tables."
            action={<Button onClick={() => setAddFloorOpen(true)}>Add floor</Button>}
          />
        ) : areas.length === 0 ? (
          <EmptyState
            title="No areas on this floor yet"
            detail="Add an area (e.g. Patio, Main Hall) before adding tables."
            action={<Button onClick={() => setAddAreaOpen(true)}>Add area</Button>}
          />
        ) : (
          areas.map((area) => (
            <div key={area.id} className="space-y-2.5">
              <h2 className="text-[13px] font-semibold text-muted-foreground">{area.name}</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {area.tables.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => handleTableClick(t)}
                    className={cn("flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-colors hover:opacity-80", STATUS_STYLE[t.displayStatus])}
                  >
                    <Armchair className="h-5 w-5" />
                    <span className="text-[13px] font-semibold">{t.label}</span>
                    <span className="text-[10.5px]">{STATUS_LABEL[t.displayStatus]}</span>
                    {t.activeSession?.guestCount != null && (
                      <span className="inline-flex items-center gap-1 text-[10px]">
                        <Users className="h-2.5 w-2.5" />
                        {t.activeSession.guestCount}
                      </span>
                    )}
                  </button>
                ))}
                <button
                  onClick={() => setAddTableArea(area)}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border p-3 text-center text-muted-foreground hover:border-border-strong hover:text-foreground"
                >
                  <Plus className="h-4 w-4" />
                  <span className="text-[10.5px]">Add table</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-[380px]">
          <DialogHeader>
            <DialogTitle>Table {selected?.label}</DialogTitle>
            <DialogDescription>{selected ? STATUS_LABEL[selected.displayStatus] : ""}</DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                <QrCode className="h-3.5 w-3.5" />
                QR codes
              </div>
              <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={handleGenerateQr} disabled={qrBusy || (qrCodes?.length ?? 0) >= 12}>
                <Plus className="mr-1 h-3 w-3" />
                Generate
              </Button>
            </div>
            {qrCodes === null ? (
              <p className="text-[11.5px] text-muted-foreground">Loading…</p>
            ) : qrCodes.length === 0 ? (
              <p className="text-[11.5px] text-muted-foreground">No QR codes yet for this table.</p>
            ) : (
              <div className="space-y-1.5">
                {qrCodes.map((qr) => (
                  <div key={qr.id} className="flex items-center justify-between gap-2 text-[11.5px]">
                    <a
                      href={`/menu/${outlet?.id}?qr=${qr.token}`}
                      target="_blank"
                      rel="noopener"
                      title="Open the menu this QR code links to"
                      className="min-w-0 truncate font-mono text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                    >
                      {qr.label || qr.token}
                    </a>
                    <button
                      onClick={() => {
                        void navigator.clipboard.writeText(`${window.location.origin}/menu/${outlet?.id}?qr=${qr.token}`).then(() => toast.success("Table menu link copied"));
                      }}
                      className="shrink-0 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      Copy link
                    </button>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-muted-foreground">{qr.scanCount} scans</span>
                      <button onClick={() => handleRegenerateQr(qr)} disabled={qrBusy} title="Regenerate">
                        <RotateCw className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                      </button>
                      <Switch checked={qr.isActive} onCheckedChange={(v) => handleToggleQr(qr, v)} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selected?.activeSession ? (
            <div className="space-y-4">
              <p className="text-[12.5px] text-muted-foreground">
                Open since {new Date(selected.activeSession.openedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                {selected.activeSession.guestCount != null ? ` · ${selected.activeSession.guestCount} guests` : ""}
              </p>
              {sessionDetail && sessionDetail.tables && sessionDetail.tables.length > 1 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Merged tables</div>
                  {sessionDetail.tables
                    .filter((t) => !t.isPrimary)
                    .map((t) => (
                      <div key={t.tableId} className="flex items-center justify-between rounded-md border border-border px-2.5 py-1.5">
                        <span className="text-[12.5px]">{tableById.get(t.tableId)?.label ?? t.tableId}</span>
                        <Button size="sm" variant="ghost" onClick={() => handleSplit(t.tableId)} disabled={busy}>
                          Split out
                        </Button>
                      </div>
                    ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Button asChild className="flex-1" variant="outline">
                  <Link href="/admin/billing">Generate / settle bill</Link>
                </Button>
                <Button className="flex-1" variant="outline" onClick={handleCloseTable} disabled={busy}>
                  Close table
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button className="flex-1" variant="outline" onClick={() => setTransferOpen(true)} disabled={busy || availableTables.length === 0}>
                  Transfer
                </Button>
                <Button className="flex-1" variant="outline" onClick={() => setMergeOpen(true)} disabled={busy || availableTables.length === 0}>
                  Merge tables
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Guests</Label>
                <Input type="number" min={1} value={guestCount} onChange={(e) => setGuestCount(e.target.value)} />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelected(null)}>
                  Cancel
                </Button>
                <Button onClick={handleSeatGuests} disabled={busy}>
                  {busy ? "Seating…" : "Seat guests"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={addFloorOpen} onOpenChange={setAddFloorOpen}>
        <DialogContent className="max-w-[360px]">
          <DialogHeader>
            <DialogTitle>Add floor</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={newFloorName} onChange={(e) => setNewFloorName(e.target.value)} placeholder="e.g. Ground Floor" onKeyDown={(e) => e.key === "Enter" && handleAddFloor()} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddFloorOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddFloor} disabled={busy || !newFloorName.trim()}>
              Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addAreaOpen} onOpenChange={setAddAreaOpen}>
        <DialogContent className="max-w-[360px]">
          <DialogHeader>
            <DialogTitle>Add area</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={newAreaName} onChange={(e) => setNewAreaName(e.target.value)} placeholder="e.g. Main Hall, Patio" onKeyDown={(e) => e.key === "Enter" && handleAddArea()} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddAreaOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddArea} disabled={busy || !newAreaName.trim()}>
              Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!addTableArea} onOpenChange={(open) => !open && setAddTableArea(null)}>
        <DialogContent className="max-w-[360px]">
          <DialogHeader>
            <DialogTitle>Add table to {addTableArea?.name}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Label</Label>
              <Input value={newTableLabel} onChange={(e) => setNewTableLabel(e.target.value)} placeholder="e.g. T1" />
            </div>
            <div className="space-y-1.5">
              <Label>Seats</Label>
              <Input type="number" min={1} value={newTableSeats} onChange={(e) => setNewTableSeats(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddTableArea(null)}>
              Cancel
            </Button>
            <Button onClick={handleAddTable} disabled={busy || !newTableLabel.trim()}>
              Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent className="max-w-[360px]">
          <DialogHeader>
            <DialogTitle>Move table {selected?.label} to…</DialogTitle>
            <DialogDescription>Only tables that are currently available are shown.</DialogDescription>
          </DialogHeader>
          {availableTables.length === 0 ? (
            <p className="text-[12.5px] text-muted-foreground">No available tables right now.</p>
          ) : (
            <div className="max-h-[260px] space-y-1 overflow-y-auto">
              {availableTables.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleTransfer(t.id)}
                  disabled={busy}
                  className="flex w-full items-center justify-between rounded-md border border-border px-3 py-2 text-left text-[12.5px] hover:bg-surface-muted"
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={mergeOpen}
        onOpenChange={(open) => {
          setMergeOpen(open);
          if (!open) setMergeTargets(new Set());
        }}
      >
        <DialogContent className="max-w-[360px]">
          <DialogHeader>
            <DialogTitle>Merge tables into {selected?.label}</DialogTitle>
            <DialogDescription>Combines their orders into one bill. Only available tables are shown.</DialogDescription>
          </DialogHeader>
          {availableTables.length === 0 ? (
            <p className="text-[12.5px] text-muted-foreground">No available tables right now.</p>
          ) : (
            <div className="max-h-[260px] space-y-1 overflow-y-auto">
              {availableTables.map((t) => (
                <label key={t.id} className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-[12.5px]">
                  <Checkbox
                    checked={mergeTargets.has(t.id)}
                    onCheckedChange={(checked) =>
                      setMergeTargets((prev) => {
                        const next = new Set(prev);
                        if (checked) next.add(t.id);
                        else next.delete(t.id);
                        return next;
                      })
                    }
                  />
                  {t.label}
                </label>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMergeOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleMerge} disabled={busy || mergeTargets.size === 0}>
              Merge {mergeTargets.size > 0 ? `(${mergeTargets.size})` : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
