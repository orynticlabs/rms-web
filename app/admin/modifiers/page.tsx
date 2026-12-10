"use client";

// Modifiers & Combos — frontend-only demo UI, no backend/DB yet (see AGENTS.md "Build order:
// design UI/UX first, then backend/DB"). Mock data only; nothing here persists.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Layers, Pencil, Plus, Tags, Trash2, X } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency, cn } from "@/lib/utils";

interface Option {
  id: string;
  name: string;
  priceDelta: number;
}
interface ModifierGroup {
  id: string;
  name: string;
  selection: "single" | "multiple";
  required: boolean;
  appliesTo: string;
  options: Option[];
}

const MOCK_GROUPS: ModifierGroup[] = [
  {
    id: "g1",
    name: "Spice Level",
    selection: "single",
    required: true,
    appliesTo: "All main course",
    options: [
      { id: "o1", name: "Mild", priceDelta: 0 },
      { id: "o2", name: "Medium", priceDelta: 0 },
      { id: "o3", name: "Spicy", priceDelta: 0 },
    ],
  },
  {
    id: "g2",
    name: "Portion Size",
    selection: "single",
    required: true,
    appliesTo: "Biryani & Rice",
    options: [
      { id: "o4", name: "Half", priceDelta: -60 },
      { id: "o5", name: "Full", priceDelta: 0 },
      { id: "o6", name: "Family (4 pax)", priceDelta: 240 },
    ],
  },
  {
    id: "g3",
    name: "Add-ons",
    selection: "multiple",
    required: false,
    appliesTo: "Main Course, Biryani & Rice",
    options: [
      { id: "o7", name: "Extra Paneer", priceDelta: 60 },
      { id: "o8", name: "Extra Raita", priceDelta: 30 },
      { id: "o9", name: "Papad", priceDelta: 20 },
    ],
  },
  {
    id: "g4",
    name: "Combo: Meal for 2",
    selection: "single",
    required: false,
    appliesTo: "Manual (combo pricing)",
    options: [
      { id: "o10", name: "Veg Combo (Paneer Butter Masala + 2 Naan + Jeera Rice)", priceDelta: 499 },
      { id: "o11", name: "Non-Veg Combo (Butter Chicken + 2 Naan + Jeera Rice)", priceDelta: 599 },
    ],
  },
];

export default function ModifiersPage() {
  const [groups, setGroups] = useState<ModifierGroup[]>(MOCK_GROUPS);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ModifierGroup | null>(null);

  const openAdd = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const toggleRequired = (g: ModifierGroup) => {
    setGroups((prev) => prev.map((x) => (x.id === g.id ? { ...x, required: !x.required } : x)));
  };

  const remove = (g: ModifierGroup) => {
    if (!confirm(`Delete modifier group "${g.name}"?`)) return;
    setGroups((prev) => prev.filter((x) => x.id !== g.id));
    toast.success("Modifier group deleted");
  };

  const save = (group: ModifierGroup) => {
    setGroups((prev) => (prev.some((g) => g.id === group.id) ? prev.map((g) => (g.id === group.id ? group : g)) : [...prev, group]));
    toast.success(editing ? "Modifier group updated" : "Modifier group added");
    setDialogOpen(false);
  };

  return (
    <AppShell section="Modifiers & Combos">
      <div className="mx-auto max-w-[1000px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="Menu"
          title="Modifiers & Combos"
          description="Spice levels, portion sizes, add-ons and combo pricing customers choose when ordering."
          actions={[{ label: "Add group", icon: Plus, variant: "primary", onClick: openAdd }]}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          {groups.map((g) => (
            <div key={g.id} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border bg-surface-muted">
                    {g.name.startsWith("Combo") ? <Tags className="h-4 w-4 text-muted-foreground" /> : <Layers className="h-4 w-4 text-muted-foreground" />}
                  </div>
                  <div>
                    <div className="text-[13.5px] font-medium">{g.name}</div>
                    <div className="text-[11.5px] text-muted-foreground">{g.appliesTo}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => { setEditing(g); setDialogOpen(true); }} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => remove(g)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="rounded-md border border-border bg-surface-muted px-2 py-0.5 text-muted-foreground capitalize">{g.selection} choice</span>
                <button onClick={() => toggleRequired(g)} className={cn("rounded-md border px-2 py-0.5", g.required ? "border-foreground/20 bg-foreground/5 font-medium" : "border-border text-muted-foreground")}>
                  {g.required ? "Required" : "Optional"}
                </button>
              </div>

              <ul className="mt-3 space-y-1.5">
                {g.options.map((o) => (
                  <li key={o.id} className="flex items-center justify-between text-[12.5px]">
                    <span>{o.name}</span>
                    <span className={cn("num", o.priceDelta > 0 ? "text-foreground" : o.priceDelta < 0 ? "text-destructive" : "text-muted-foreground")}>
                      {o.priceDelta === 0 ? "No charge" : `${o.priceDelta > 0 ? "+" : ""}${formatCurrency(o.priceDelta)}`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <ModifierDialog open={dialogOpen} onOpenChange={setDialogOpen} group={editing} onSave={save} />
    </AppShell>
  );
}

function ModifierDialog({
  open,
  onOpenChange,
  group,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: ModifierGroup | null;
  onSave: (group: ModifierGroup) => void;
}) {
  const [name, setName] = useState("");
  const [appliesTo, setAppliesTo] = useState("");
  const [selection, setSelection] = useState<"single" | "multiple">("single");
  const [options, setOptions] = useState<Option[]>([{ id: `o${Date.now()}`, name: "", priceDelta: 0 }]);

  useEffect(() => {
    if (!open) return;
    if (group) {
      setName(group.name);
      setAppliesTo(group.appliesTo);
      setSelection(group.selection);
      setOptions(group.options);
    } else {
      setName("");
      setAppliesTo("");
      setSelection("single");
      setOptions([{ id: `o${Date.now()}`, name: "", priceDelta: 0 }]);
    }
  }, [open, group]);

  const addOption = () => setOptions((prev) => [...prev, { id: `o${Date.now()}`, name: "", priceDelta: 0 }]);
  const updateOption = (id: string, patch: Partial<Option>) => setOptions((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  const removeOption = (id: string) => setOptions((prev) => prev.filter((o) => o.id !== id));

  const reset = () => {
    setName("");
    setAppliesTo("");
    setSelection("single");
    setOptions([{ id: `o${Date.now()}`, name: "", priceDelta: 0 }]);
  };

  const handleSave = () => {
    if (!name.trim()) return toast.error("Group name is required.");
    const cleanOptions = options.filter((o) => o.name.trim());
    if (cleanOptions.length === 0) return toast.error("Add at least one option.");
    onSave({
      id: group?.id ?? `g${Date.now()}`,
      name: name.trim(),
      appliesTo: appliesTo.trim() || "Not assigned",
      selection,
      required: group?.required ?? false,
      options: cleanOptions,
    });
    reset();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
    >
      <DialogContent className="max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{group ? "Edit modifier group" : "Add modifier group"}</DialogTitle>
          <DialogDescription>Shown to customers when they add this item to their order.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Group name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Spice Level" />
            </div>
            <div className="space-y-1.5">
              <Label>Applies to</Label>
              <Input value={appliesTo} onChange={(e) => setAppliesTo(e.target.value)} placeholder="e.g. Main Course" />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
            <span className="text-[12.5px]">Allow multiple selections</span>
            <Switch checked={selection === "multiple"} onCheckedChange={(v) => setSelection(v ? "multiple" : "single")} />
          </div>
          <div className="space-y-2">
            <Label>Options</Label>
            {options.map((o) => (
              <div key={o.id} className="flex items-center gap-2">
                <Input className="flex-1" value={o.name} onChange={(e) => updateOption(o.id, { name: e.target.value })} placeholder="Option name" />
                <Input
                  type="number"
                  className="w-24"
                  value={o.priceDelta}
                  onChange={(e) => updateOption(o.id, { priceDelta: Number(e.target.value) || 0 })}
                  placeholder="±₹"
                />
                <button onClick={() => removeOption(o.id)} className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={addOption}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Add option
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
