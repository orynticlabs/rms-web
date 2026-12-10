"use client";

// Third admin screen for Module 02's POS backend, after POS and Billing — same non-conflict
// reasoning (see the plan's "Stage: First admin UI for Module 02"): "Payments" is a placeholder
// nav slot today, no old-schema page to orphan. Covers the two PaymentsController/
// CashierShiftsService features Billing didn't: cashier shift open/close and per-payment refunds.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Wallet, Undo2 } from "lucide-react";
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
  listOutlets,
  listBills,
  listPaymentsForBill,
  refundPayment,
  getCurrentShift,
  openShift,
  closeShift,
  type Outlet,
  type Bill,
  type CashierShift,
  type PaymentWithRefunds,
} from "@/lib/pos-api";

const money = (n: number) => `₹${n.toFixed(2)}`;

export default function PaymentsPage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [shift, setShift] = useState<CashierShift | null>(null);
  const [paidBills, setPaidBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openingFloat, setOpeningFloat] = useState("0");
  const [closingDialog, setClosingDialog] = useState(false);
  const [closingCash, setClosingCash] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [refunding, setRefunding] = useState<PaymentWithRefunds | null>(null);

  const load = async (outletId: string) => {
    const [currentShift, bills] = await Promise.all([getCurrentShift(outletId), listBills(outletId)]);
    setShift(currentShift);
    setPaidBills(bills.filter((b) => b.status === "paid"));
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

  const refresh = () => outlet && load(outlet.id).catch(() => {});

  const handleOpenShift = async () => {
    if (!outlet) return;
    setSubmitting(true);
    try {
      await openShift(outlet.id, Number(openingFloat) || 0);
      toast.success("Shift opened.");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't open a shift.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseShift = async () => {
    if (!outlet || !shift) return;
    setSubmitting(true);
    try {
      const closed = await closeShift(outlet.id, shift.id, Number(closingCash) || 0);
      const variance = Number(closed.variance ?? 0);
      toast.success(
        variance === 0
          ? "Shift closed — cash matched exactly."
          : `Shift closed — variance ${variance > 0 ? "+" : ""}${money(variance)}.`,
      );
      setClosingDialog(false);
      setClosingCash("");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't close the shift.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppShell section="Payments">
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
          Loading payments…
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell section="Payments">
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
    <AppShell section="Payments">
      <div className="flex h-full min-h-0 flex-col gap-6 overflow-y-auto pb-6">
        <PageHeader
          eyebrow="Finance"
          title="Payments"
          description={outlet ? `Cashier shift and settled payments for ${outlet.name}.` : undefined}
        />

        <section className="rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center gap-1.5 text-[13.5px] font-medium">
            <Wallet className="h-4 w-4" />
            Cashier shift
          </div>
          {shift ? (
            <div className="mt-3 space-y-2 text-[12.5px]">
              <div className="flex justify-between text-muted-foreground">
                <span>Opened</span>
                <span>{new Date(shift.openedAt).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Opening float</span>
                <span>{money(Number(shift.openingFloat))}</span>
              </div>
              <Button size="sm" onClick={() => setClosingDialog(true)}>
                Close shift
              </Button>
            </div>
          ) : (
            <div className="mt-3 flex items-end gap-2">
              <div>
                <Label className="text-[12.5px]">Opening float</Label>
                <Input
                  type="number"
                  value={openingFloat}
                  onChange={(e) => setOpeningFloat(e.target.value)}
                  className="w-[140px]"
                />
              </div>
              <Button size="sm" onClick={handleOpenShift} disabled={submitting}>
                Open shift
              </Button>
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-[14px] font-semibold">Settled bills</h2>
          {paidBills.length === 0 && (
            <p className="text-[12.5px] text-muted-foreground">No settled bills yet.</p>
          )}
          <div className="space-y-3">
            {outlet &&
              paidBills.map((bill) => (
                <PaidBillCard key={bill.id} bill={bill} outletId={outlet.id} onRefund={setRefunding} />
              ))}
          </div>
        </section>
      </div>

      {closingDialog && shift && (
        <Dialog open onOpenChange={(open) => !open && setClosingDialog(false)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Close shift</DialogTitle>
            </DialogHeader>
            <div>
              <Label className="text-[12.5px]">Cash counted in drawer</Label>
              <Input type="number" value={closingCash} onChange={(e) => setClosingCash(e.target.value)} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setClosingDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleCloseShift} disabled={submitting}>
                {submitting ? "Closing…" : "Confirm close"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {refunding && outlet && (
        <RefundDialog
          payment={refunding}
          outletId={outlet.id}
          onClose={() => setRefunding(null)}
          onRefunded={() => {
            setRefunding(null);
            refresh();
          }}
        />
      )}
    </AppShell>
  );
}

function PaidBillCard({
  bill,
  outletId,
  onRefund,
}: {
  bill: Bill;
  outletId: string;
  onRefund: (payment: PaymentWithRefunds) => void;
}) {
  const [payments, setPayments] = useState<PaymentWithRefunds[] | null>(null);

  useEffect(() => {
    listPaymentsForBill(outletId, bill.id)
      .then(setPayments)
      .catch(() => setPayments([]));
  }, [outletId, bill.id]);

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between text-[13.5px] font-medium">
        <span>{money(Number(bill.grandTotal))}</span>
        <span className="text-[12px] text-muted-foreground">
          {new Date(bill.paidAt ?? bill.createdAt).toLocaleString()}
        </span>
      </div>
      <div className="mt-2 space-y-2">
        {payments === null && <p className="text-[12px] text-muted-foreground">Loading payments…</p>}
        {payments?.map((payment) => {
          const refundedTotal = payment.refunds.reduce((sum, r) => sum + Number(r.amount), 0);
          const remaining = Number(payment.amount) - refundedTotal;
          return (
            <div key={payment.id} className="flex items-center justify-between text-[12.5px]">
              <div>
                <Badge variant="secondary" className="mr-2">
                  {payment.method}
                </Badge>
                {money(Number(payment.amount))}
                {refundedTotal > 0 && (
                  <span className="ml-2 text-muted-foreground">(refunded {money(refundedTotal)})</span>
                )}
              </div>
              <Button
                size="sm"
                variant="ghost"
                disabled={remaining <= 0}
                onClick={() => onRefund(payment)}
              >
                <Undo2 className="h-3.5 w-3.5" /> Refund
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RefundDialog({
  payment,
  outletId,
  onClose,
  onRefunded,
}: {
  payment: PaymentWithRefunds;
  outletId: string;
  onClose: () => void;
  onRefunded: () => void;
}) {
  const refundedTotal = payment.refunds.reduce((sum, r) => sum + Number(r.amount), 0);
  const remaining = Number(payment.amount) - refundedTotal;
  const [amount, setAmount] = useState(String(remaining));
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!reason.trim()) {
      toast.error("A reason is required.");
      return;
    }
    setSubmitting(true);
    try {
      await refundPayment(outletId, payment.id, { amount: Number(amount), reason: reason.trim() });
      toast.success("Refund recorded.");
      onRefunded();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't record the refund.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Refund {payment.method} payment</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-[12.5px]">Amount (up to {money(remaining)})</Label>
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div>
            <Label className="text-[12.5px]">Reason</Label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. item returned" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Refunding…" : "Confirm refund"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
