"use client";

// Reservations against restaurant-cafe-backend's new Reservations module (added this pass —
// no backend existed for this at all before; see AGENTS.md's migration checklist "List 2").
// UI pattern ported from the old /admin/reservations screen (status pills, today/upcoming/past
// grouping, table assignment, WhatsApp message link) — same meaning, new backend. New route, not
// a replacement: the old page has real booking data with no migration path to this backend.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MessageCircle, Phone, Plus, RefreshCw, Users, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  listOutlets,
  listReservations,
  createReservation,
  updateReservation,
  listTables,
  type Outlet,
  type Reservation,
  type ReservationStatus,
  type DiningTable,
} from "@/lib/pos-api";

const POLL_MS = 15_000;
type View = "today" | "upcoming" | "past";

const STATUS: Record<ReservationStatus, { label: string; className: string }> = {
  new: { label: "New request", className: "bg-brand-orange/10 text-brand-orange" },
  confirmed: { label: "Confirmed", className: "bg-info/10 text-info" },
  seated: { label: "Seated", className: "bg-success/10 text-success" },
  declined: { label: "Declined", className: "bg-surface-muted text-muted-foreground" },
  cancelled: { label: "Cancelled", className: "bg-surface-muted text-muted-foreground" },
  no_show: { label: "No-show", className: "bg-destructive/10 text-destructive" },
};

const dayKey = (d: Date) => d.toLocaleDateString("en-CA");
const fmtDay = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

function waLink(r: Reservation) {
  const digits = r.customerPhone.replace(/\D/g, "");
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const text =
    r.status === "declined"
      ? `Hi ${r.customerName}, sorry — we're fully booked for ${fmtDay(r.reservedFor)} at ${fmtTime(r.reservedFor)}. Hope to see you another time!`
      : `Hi ${r.customerName}, your table for ${r.partySize} is confirmed for ${fmtDay(r.reservedFor)} at ${fmtTime(r.reservedFor)}. See you soon!`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export default function ReservationsNewPage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [items, setItems] = useState<Reservation[] | null>(null);
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [view, setView] = useState<View>("today");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async (outletId: string, manual = false) => {
    try {
      setItems(await listReservations(outletId));
    } catch (err) {
      if (manual) toast.error(err instanceof Error ? err.message : "Couldn't load reservations.");
    }
  };

  useEffect(() => {
    void (async () => {
      try {
        const outlets = await listOutlets();
        if (outlets.length === 0) {
          setError("No outlets found for this tenant yet.");
          return;
        }
        const current = outlets.find((o) => o.isDefault) ?? outlets[0];
        setOutlet(current);
        void load(current.id);
        listTables(current.id).then(setTables, () => {});
        const interval = setInterval(() => void load(current.id), POLL_MS);
        return () => clearInterval(interval);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
      }
    })();
  }, []);

  const patch = async (r: Reservation, body: { status?: ReservationStatus; tableId?: string | null }) => {
    if (!outlet) return;
    const table = body.tableId !== undefined ? tables.find((t) => t.id === body.tableId) : undefined;
    setItems((prev) =>
      (prev ?? []).map((x) => (x.id === r.id ? { ...x, ...body, ...(body.tableId !== undefined ? { table: table ? { id: table.id, label: table.label } : null } : {}) } : x)),
    );
    try {
      await updateReservation(outlet.id, r.id, body);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update the booking.");
      void load(outlet.id, true);
    }
  };

  if (error) {
    return (
      <AppShell section="Reservations">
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

  const today = dayKey(new Date());
  const all = items ?? [];
  const byView: Record<View, Reservation[]> = {
    today: all.filter((r) => dayKey(new Date(r.reservedFor)) === today),
    upcoming: all.filter((r) => dayKey(new Date(r.reservedFor)) > today),
    past: all.filter((r) => dayKey(new Date(r.reservedFor)) < today).reverse(),
  };
  const pending = all.filter((r) => r.status === "new" && dayKey(new Date(r.reservedFor)) >= today).length;
  const shown = byView[view];
  const guestsToday = byView.today.filter((r) => r.status === "confirmed" || r.status === "seated").reduce((n, r) => n + r.partySize, 0);

  return (
    <AppShell section="Reservations">
      <div className="mx-auto max-w-[1400px] space-y-5 p-6 lg:p-8">
        <PageHeader
          eyebrow="Tables & Floor"
          title="Reservations"
          description="Booking requests and staff-added bookings on the new POS backend."
          actions={[
            { label: "Refresh", icon: RefreshCw, onClick: () => outlet && load(outlet.id, true) },
            { label: "Add booking", icon: Plus, variant: "primary", onClick: () => setAdding(true) },
          ]}
        />

        {!items ? (
          <div className="h-64 animate-pulse rounded-xl border border-border bg-surface-muted" />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-lg border border-border bg-surface-muted p-0.5 text-[12.5px]">
                {(["today", "upcoming", "past"] as View[]).map((v) => (
                  <button
                    key={v}
                    onClick={() => setView(v)}
                    className={cn("h-8 rounded-md px-3 capitalize", view === v ? "bg-surface font-medium shadow-xs" : "text-muted-foreground hover:text-foreground")}
                  >
                    {v === "past" ? "Past" : v} <span className="num text-muted-foreground">{byView[v].length}</span>
                  </button>
                ))}
              </div>
              {pending > 0 && <span className="rounded-full bg-brand-orange/10 px-2.5 py-1 text-[12px] font-semibold text-brand-orange">{pending} awaiting confirmation</span>}
              {view === "today" && <span className="ml-auto text-[12px] text-muted-foreground">{guestsToday} guests expected today</span>}
            </div>

            {shown.length === 0 ? (
              <EmptyState
                title={view === "today" ? "No bookings today" : view === "upcoming" ? "No upcoming bookings" : "Nothing in the past"}
                detail="Add phone bookings with “Add booking”."
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-border bg-surface">
                {shown.map((r, i) => {
                  const showDay = view !== "today" && (i === 0 || dayKey(new Date(shown[i - 1].reservedFor)) !== dayKey(new Date(r.reservedFor)));
                  const open = r.status === "new" || r.status === "confirmed";
                  return (
                    <div key={r.id}>
                      {showDay && <div className="border-b border-border bg-surface-muted/50 px-4 py-1.5 text-[11.5px] font-semibold text-muted-foreground">{fmtDay(r.reservedFor)}</div>}
                      <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-4 py-3 last:border-0", r.status === "new" && "bg-brand-orange/[0.03]")}>
                        <div className="w-16 shrink-0 text-[15px] font-semibold num">{fmtTime(r.reservedFor)}</div>
                        <div className="min-w-[180px] flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[13.5px] font-semibold">{r.customerName}</span>
                            <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground">
                              <Users className="h-3 w-3" />
                              {r.partySize}
                            </span>
                            <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-semibold", STATUS[r.status].className)}>{STATUS[r.status].label}</span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11.5px] text-muted-foreground">
                            <a href={`tel:${r.customerPhone}`} className="inline-flex items-center gap-1 hover:text-foreground">
                              <Phone className="h-3 w-3" />
                              {r.customerPhone}
                            </a>
                            <span>{r.source === "website" ? "From website" : "Added by staff"}</span>
                          </div>
                          {r.notes && <p className="mt-1 text-[12px] italic text-muted-foreground">&ldquo;{r.notes}&rdquo;</p>}
                        </div>

                        {(r.status === "confirmed" || r.status === "seated") && (
                          <select
                            value={r.tableId ?? ""}
                            onChange={(e) => patch(r, { tableId: e.target.value || null })}
                            className="h-8 rounded-md border border-border bg-surface px-2 text-[12px]"
                            aria-label="Table"
                          >
                            <option value="">No table</option>
                            {tables.map((t) => (
                              <option key={t.id} value={t.id}>
                                Table {t.label} · {t.seats} seats
                              </option>
                            ))}
                          </select>
                        )}

                        <div className="flex flex-wrap gap-1.5">
                          {r.status === "new" && (
                            <>
                              <Button className="h-8 px-3 text-[12px]" onClick={() => patch(r, { status: "confirmed" })}>
                                Confirm
                              </Button>
                              <Button variant="outline" className="h-8 px-3 text-[12px]" onClick={() => patch(r, { status: "declined" })}>
                                Decline
                              </Button>
                            </>
                          )}
                          {r.status === "confirmed" && (
                            <>
                              <Button className="h-8 px-3 text-[12px]" onClick={() => patch(r, { status: "seated" })}>
                                Seat
                              </Button>
                              <Button variant="outline" className="h-8 px-3 text-[12px]" onClick={() => patch(r, { status: "no_show" })}>
                                No-show
                              </Button>
                              <Button variant="outline" className="h-8 px-3 text-[12px]" onClick={() => confirm(`Cancel ${r.customerName}'s booking?`) && patch(r, { status: "cancelled" })}>
                                Cancel
                              </Button>
                            </>
                          )}
                          {(open || r.status === "declined") && (
                            <a
                              href={waLink(r)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-[12px] font-medium hover:bg-surface-muted"
                              title="Opens WhatsApp with a ready message — you send it"
                            >
                              <MessageCircle className="h-3.5 w-3.5" /> Message
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {outlet && (
        <AddBookingDialog
          open={adding}
          onOpenChange={setAdding}
          outletId={outlet.id}
          onAdded={(r) => setItems((prev) => [...(prev ?? []), r].sort((a, b) => a.reservedFor.localeCompare(b.reservedFor)))}
        />
      )}
    </AppShell>
  );
}

function AddBookingDialog({
  open,
  onOpenChange,
  outletId,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  outletId: string;
  onAdded: (r: Reservation) => void;
}) {
  const [form, setForm] = useState({ customerName: "", customerPhone: "", partySize: "2", date: new Date().toLocaleDateString("en-CA"), time: "20:00", notes: "" });
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const reservedFor = new Date(`${form.date}T${form.time}:00`).toISOString();
      const reservation = await createReservation(outletId, {
        customerName: form.customerName,
        customerPhone: form.customerPhone,
        partySize: Number(form.partySize),
        reservedFor,
        notes: form.notes,
        source: "staff",
      });
      onAdded(reservation);
      toast.success(`Booked ${reservation.customerName} for ${reservation.partySize}`);
      setForm((f) => ({ ...f, customerName: "", customerPhone: "", notes: "" }));
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add the booking.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Add a booking</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="b-name">Guest name</Label>
              <Input id="b-name" value={form.customerName} onChange={set("customerName")} required maxLength={80} autoFocus />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="b-phone">Phone</Label>
              <Input id="b-phone" value={form.customerPhone} onChange={set("customerPhone")} required placeholder="+91 98XXX XXXXX" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="b-date">Date</Label>
              <Input id="b-date" type="date" value={form.date} onChange={set("date")} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="b-time">Time</Label>
              <Input id="b-time" type="time" value={form.time} onChange={set("time")} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="b-party">Guests</Label>
              <Input id="b-party" type="number" min={1} max={100} value={form.partySize} onChange={set("partySize")} required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="b-notes">Notes</Label>
            <Textarea id="b-notes" rows={2} value={form.notes} onChange={set("notes")} placeholder="Birthday, high chair, window seat…" maxLength={500} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Add booking"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
