"use client";

// Second admin screen for Module 02's POS backend (restaurant-cafe-backend), after /admin/pos.
// Built on the same nav-conflict reasoning as POS — see the plan's "Stage: First admin UI for
// Module 02": "Billing & GST" is a placeholder nav slot today, no old-schema page to orphan.
// Closes the loop POS opened: dine-in orders placed there sit unbilled until a Bill is generated
// here and settled.

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Receipt, Trash2 } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  listOutlets,
  listTables,
  listBills,
  createBill,
  voidBill,
  settleBill,
  listTaxRules,
  createTaxRule,
  listServiceChargeRules,
  createServiceChargeRule,
  type Outlet,
  type DiningTable,
  type Bill,
  type TaxRule,
  type ServiceChargeRule,
  type DiscountType,
  type PaymentMethod,
} from "@/lib/pos-api";

const money = (n: number) => `₹${n.toFixed(2)}`;

const PAYMENT_METHODS: PaymentMethod[] = ["cash", "card", "upi", "wallet", "other"];

export default function BillingPage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [taxRules, setTaxRules] = useState<TaxRule[]>([]);
  const [serviceChargeRules, setServiceChargeRules] = useState<ServiceChargeRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settling, setSettling] = useState<Bill | null>(null);
  const [settingUpRates, setSettingUpRates] = useState(false);
  const [generatingFor, setGeneratingFor] = useState<DiningTable | null>(null);
  const [discountType, setDiscountType] = useState<"none" | DiscountType>("none");
  const [discountValue, setDiscountValue] = useState("");
  const [generating, setGenerating] = useState(false);

  const load = async (outletId: string) => {
    const [fetchedTables, fetchedBills, fetchedTaxRules, fetchedServiceCharges] = await Promise.all([
      listTables(outletId),
      listBills(outletId),
      listTaxRules(),
      listServiceChargeRules(),
    ]);
    setTables(fetchedTables);
    setBills(fetchedBills);
    setTaxRules(fetchedTaxRules);
    setServiceChargeRules(fetchedServiceCharges);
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
        await load(current.id);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Couldn't connect to the backend. Sign out and back in, then try again.",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const hasDefaultTaxRule = taxRules.some((r) => r.isDefault && r.isActive);
  const hasDefaultServiceCharge = serviceChargeRules.some((r) => r.isDefault && r.isActive);

  const occupiedTables = useMemo(
    () => tables.filter((t) => t.activeSession && !bills.some((b) => b.tableSessionId === t.activeSession!.id && b.status === "open")),
    [tables, bills],
  );
  const openBills = useMemo(() => bills.filter((b) => b.status === "open"), [bills]);

  const refresh = () => outlet && load(outlet.id).catch(() => {});

  const openGenerateDialog = (table: DiningTable) => {
    setGeneratingFor(table);
    setDiscountType("none");
    setDiscountValue("");
  };

  const handleGenerateBill = async () => {
    if (!outlet || !generatingFor?.activeSession) return;
    setGenerating(true);
    try {
      const bill = await createBill(outlet.id, {
        tableSessionId: generatingFor.activeSession.id,
        ...(discountType !== "none" && Number(discountValue) > 0 ? { discountType, discountValue: Number(discountValue) } : {}),
      });
      toast.success(`Bill generated for ${generatingFor.name ?? generatingFor.label} — ${money(Number(bill.grandTotal))}`);
      setGeneratingFor(null);
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't generate the bill.");
    } finally {
      setGenerating(false);
    }
  };

  const handleVoidBill = async (bill: Bill) => {
    if (!outlet) return;
    if (!confirm(`Void this ${money(Number(bill.grandTotal))} bill? This cannot be undone.`)) return;
    try {
      await voidBill(outlet.id, bill.id);
      toast.success("Bill voided.");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't void the bill.");
    }
  };

  if (loading) {
    return (
      <AppShell section="Billing & GST">
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
          Loading billing…
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell section="Billing & GST">
        <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm font-medium">{error}</p>
          <p className="text-[12.5px] text-muted-foreground">
            This screen talks to restaurant-cafe-backend directly — make sure it's running and
            that you're signed in.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell section="Billing & GST">
      <div className="flex h-full min-h-0 flex-col gap-6 overflow-y-auto pb-6">
        <PageHeader
          eyebrow="Finance"
          title="Billing & GST"
          description={outlet ? `Generating and settling bills for ${outlet.name}.` : undefined}
        />

        {(!hasDefaultTaxRule || !hasDefaultServiceCharge) && (
          <div className="flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 p-4 text-[13px]">
            <div>
              <p className="font-medium text-amber-900">GST / service charge not configured yet</p>
              <p className="text-amber-800">
                Bills will generate with 0% tax and 0% service charge until a default rule is set.
              </p>
            </div>
            <Button size="sm" onClick={() => setSettingUpRates(true)}>
              Set up now
            </Button>
          </div>
        )}

        <section className="space-y-3">
          <h2 className="text-[14px] font-semibold">Occupied tables ready to bill</h2>
          {occupiedTables.length === 0 && (
            <p className="text-[12.5px] text-muted-foreground">No occupied tables with unbilled orders.</p>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {occupiedTables.map((table) => (
              <div key={table.id} className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[13.5px] font-medium">{table.name ?? table.label}</span>
                  <Badge variant="secondary">{table.displayStatus}</Badge>
                </div>
                <Button size="sm" onClick={() => openGenerateDialog(table)}>
                  Generate bill
                </Button>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-[14px] font-semibold">Open bills</h2>
          {openBills.length === 0 && (
            <p className="text-[12.5px] text-muted-foreground">No open bills.</p>
          )}
          <div className="space-y-3">
            {openBills.map((bill) => (
              <BillCard key={bill.id} bill={bill} onSettle={() => setSettling(bill)} onVoid={() => handleVoidBill(bill)} />
            ))}
          </div>
        </section>
      </div>

      {generatingFor && (
        <Dialog open onOpenChange={(open) => !open && setGeneratingFor(null)}>
          <DialogContent className="max-w-[360px]">
            <DialogHeader>
              <DialogTitle>Generate bill — {generatingFor.name ?? generatingFor.label}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="text-[12.5px]">Discount (optional)</Label>
                <div className="mt-1.5 flex gap-2">
                  <Select value={discountType} onValueChange={(v) => setDiscountType(v as "none" | DiscountType)}>
                    <SelectTrigger className="w-[120px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="flat">Flat ₹</SelectItem>
                      <SelectItem value="percent">Percent %</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    min={0}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    disabled={discountType === "none"}
                    placeholder={discountType === "percent" ? "e.g. 10" : "e.g. 50"}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setGeneratingFor(null)}>
                Cancel
              </Button>
              <Button onClick={handleGenerateBill} disabled={generating}>
                {generating ? "Generating…" : "Generate bill"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {settling && outlet && (
        <SettleDialog
          bill={settling}
          outletId={outlet.id}
          onClose={() => setSettling(null)}
          onSettled={() => {
            setSettling(null);
            refresh();
          }}
        />
      )}

      {settingUpRates && (
        <RatesSetupDialog
          hasTaxRule={hasDefaultTaxRule}
          hasServiceCharge={hasDefaultServiceCharge}
          onClose={() => setSettingUpRates(false)}
          onDone={() => {
            setSettingUpRates(false);
            refresh();
          }}
        />
      )}
    </AppShell>
  );
}

function BillCard({ bill, onSettle, onVoid }: { bill: Bill; onSettle: () => void; onVoid: () => void }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[13.5px] font-medium">
          <Receipt className="h-4 w-4" />
          {money(Number(bill.grandTotal))}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={onVoid}>
            Void
          </Button>
          <Button size="sm" onClick={onSettle}>
            Settle
          </Button>
        </div>
      </div>
      <div className="mt-3 space-y-1 text-[12.5px] text-muted-foreground">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{money(Number(bill.subtotal))}</span>
        </div>
        {Number(bill.discountAmount) > 0 && (
          <div className="flex justify-between">
            <span>Discount</span>
            <span>-{money(Number(bill.discountAmount))}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>Service charge ({Number(bill.serviceChargeRatePercent)}%)</span>
          <span>{money(Number(bill.serviceChargeAmount))}</span>
        </div>
        <div className="flex justify-between">
          <span>CGST ({Number(bill.cgstRatePercent)}%)</span>
          <span>{money(Number(bill.cgstAmount))}</span>
        </div>
        <div className="flex justify-between">
          <span>SGST ({Number(bill.sgstRatePercent)}%)</span>
          <span>{money(Number(bill.sgstAmount))}</span>
        </div>
        <div className="flex justify-between border-t border-border pt-1 font-semibold text-foreground">
          <span>Grand total</span>
          <span>{money(Number(bill.grandTotal))}</span>
        </div>
      </div>
    </div>
  );
}

function SettleDialog({
  bill,
  outletId,
  onClose,
  onSettled,
}: {
  bill: Bill;
  outletId: string;
  onClose: () => void;
  onSettled: () => void;
}) {
  const [tenders, setTenders] = useState<{ method: PaymentMethod; amount: string }[]>([
    { method: "cash", amount: String(Number(bill.grandTotal)) },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const total = tenders.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const remaining = Number(bill.grandTotal) - total;

  const updateTender = (index: number, patch: Partial<{ method: PaymentMethod; amount: string }>) => {
    setTenders((prev) => prev.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  };

  const handleSubmit = async () => {
    const payments = tenders
      .map((t) => ({ method: t.method, amount: Number(t.amount) }))
      .filter((t) => t.amount > 0);
    if (payments.length === 0) {
      toast.error("Enter at least one payment amount.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await settleBill(outletId, bill.id, payments);
      toast.success(
        result.changeDue > 0
          ? `Bill settled — change due ${money(result.changeDue)}`
          : "Bill settled.",
      );
      onSettled();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't settle the bill.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settle bill — {money(Number(bill.grandTotal))}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {tenders.map((tender, i) => (
            <div key={i} className="flex items-center gap-2">
              <Select value={tender.method} onValueChange={(v) => updateTender(i, { method: v as PaymentMethod })}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                value={tender.amount}
                onChange={(e) => updateTender(i, { amount: e.target.value })}
                className="flex-1"
              />
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setTenders((prev) => prev.filter((_, idx) => idx !== i))}
                disabled={tenders.length === 1}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setTenders((prev) => [...prev, { method: "cash", amount: "" }])}
          >
            <Plus className="h-3.5 w-3.5" /> Add tender
          </Button>

          <div className="flex justify-between border-t border-border pt-2 text-[13px] font-medium">
            <span>{remaining > 0 ? "Remaining" : remaining < 0 ? "Change due" : "Fully covered"}</span>
            <span>{money(Math.abs(remaining))}</span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Settling…" : "Confirm payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RatesSetupDialog({
  hasTaxRule,
  hasServiceCharge,
  onClose,
  onDone,
}: {
  hasTaxRule: boolean;
  hasServiceCharge: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [cgst, setCgst] = useState("2.5");
  const [sgst, setSgst] = useState("2.5");
  const [serviceChargeRate, setServiceChargeRate] = useState("0");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (!hasTaxRule) {
        await createTaxRule({
          name: "Standard GST",
          cgstRatePercent: Number(cgst),
          sgstRatePercent: Number(sgst),
          isDefault: true,
        });
      }
      if (!hasServiceCharge) {
        await createServiceChargeRule({
          name: "Standard Service Charge",
          ratePercent: Number(serviceChargeRate),
          isDefault: true,
        });
      }
      toast.success("Tax and service charge rules saved.");
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the rules.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Set up GST & service charge</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {!hasTaxRule && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[12.5px]">CGST %</Label>
                <Input type="number" value={cgst} onChange={(e) => setCgst(e.target.value)} />
              </div>
              <div>
                <Label className="text-[12.5px]">SGST %</Label>
                <Input type="number" value={sgst} onChange={(e) => setSgst(e.target.value)} />
              </div>
            </div>
          )}
          {!hasServiceCharge && (
            <div>
              <Label className="text-[12.5px]">Service charge %</Label>
              <Input
                type="number"
                value={serviceChargeRate}
                onChange={(e) => setServiceChargeRate(e.target.value)}
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Saving…" : "Save as default"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
