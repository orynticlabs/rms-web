"use client";

// Recipes & Costing — frontend-only demo UI, no backend/DB yet. menu_item_ingredients already
// exists as a table (scripts/migrations/002_menu_and_inventory.sql) but nothing reads/writes it
// for costing yet — this is a standalone mock view of what that could look like.

import { useMemo, useState } from "react";
import { ChefHat, TrendingDown, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatCurrency, cn } from "@/lib/utils";

interface RecipeLine {
  ingredient: string;
  qty: string;
  unitCost: number;
}
interface Recipe {
  id: string;
  name: string;
  category: string;
  price: number;
  lines: RecipeLine[];
}

const RECIPES: Recipe[] = [
  {
    id: "r1",
    name: "Butter Chicken",
    category: "Main Course",
    price: 320,
    lines: [
      { ingredient: "Chicken", qty: "200 g", unitCost: 60 },
      { ingredient: "Fresh Cream", qty: "50 ml", unitCost: 18 },
      { ingredient: "Butter", qty: "20 g", unitCost: 8 },
      { ingredient: "Tomato", qty: "100 g", unitCost: 6 },
    ],
  },
  {
    id: "r2",
    name: "Paneer Butter Masala",
    category: "Main Course",
    price: 260,
    lines: [
      { ingredient: "Paneer", qty: "150 g", unitCost: 45 },
      { ingredient: "Fresh Cream", qty: "40 ml", unitCost: 14 },
      { ingredient: "Butter", qty: "15 g", unitCost: 6 },
      { ingredient: "Tomato", qty: "80 g", unitCost: 5 },
    ],
  },
  {
    id: "r3",
    name: "Hyderabadi Chicken Biryani",
    category: "Biryani & Rice",
    price: 320,
    lines: [
      { ingredient: "Basmati Rice", qty: "200 g", unitCost: 20 },
      { ingredient: "Chicken", qty: "180 g", unitCost: 54 },
      { ingredient: "Onion", qty: "60 g", unitCost: 3 },
      { ingredient: "Ginger-Garlic Paste", qty: "15 g", unitCost: 4 },
    ],
  },
  {
    id: "r4",
    name: "Dal Makhani",
    category: "Main Course",
    price: 220,
    lines: [
      { ingredient: "Fresh Cream", qty: "60 ml", unitCost: 22 },
      { ingredient: "Butter", qty: "25 g", unitCost: 10 },
      { ingredient: "Onion", qty: "40 g", unitCost: 2 },
    ],
  },
  {
    id: "r5",
    name: "Butter Naan",
    category: "Breads",
    price: 60,
    lines: [
      { ingredient: "Wheat Flour", qty: "80 g", unitCost: 4 },
      { ingredient: "Butter", qty: "8 g", unitCost: 3 },
      { ingredient: "Milk", qty: "20 ml", unitCost: 2 },
    ],
  },
  {
    id: "r6",
    name: "Mango Lassi",
    category: "Beverages",
    price: 110,
    lines: [
      { ingredient: "Milk", qty: "150 ml", unitCost: 9 },
      { ingredient: "Mango Pulp", qty: "100 g", unitCost: 14 },
    ],
  },
];

function costOf(r: Recipe) {
  return r.lines.reduce((sum, l) => sum + l.unitCost, 0);
}

export default function RecipesPage() {
  const [selected, setSelected] = useState<Recipe | null>(null);

  const rows = useMemo(
    () =>
      RECIPES.map((r) => {
        const cost = costOf(r);
        const margin = r.price > 0 ? ((r.price - cost) / r.price) * 100 : 0;
        const foodCostPct = r.price > 0 ? (cost / r.price) * 100 : 0;
        return { ...r, cost, margin, foodCostPct };
      }),
    [],
  );

  const avgFoodCost = rows.reduce((s, r) => s + r.foodCostPct, 0) / rows.length;

  return (
    <AppShell section="Recipes & Costing">
      <div className="mx-auto max-w-[1100px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="Inventory"
          title="Recipes & Costing"
          description="What each menu item costs to make, based on its recipe's ingredient quantities."
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Recipes costed", value: String(rows.length) },
            { label: "Avg. food cost %", value: `${avgFoodCost.toFixed(1)}%` },
            { label: "Best margin", value: rows.reduce((a, b) => (b.margin > a.margin ? b : a)).name },
            { label: "Tightest margin", value: rows.reduce((a, b) => (b.margin < a.margin ? b : a)).name },
          ].map((m) => (
            <div key={m.label} className="rounded-xl border border-border bg-surface p-4">
              <div className="text-[11.5px] text-muted-foreground">{m.label}</div>
              <div className="mt-1 truncate text-[15px] font-semibold">{m.value}</div>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[640px] text-[13px]">
            <thead className="border-b border-border bg-surface-muted/50 text-[11px] text-muted-foreground">
              <tr>
                <th className="h-9 px-4 text-left font-medium">Item</th>
                <th className="h-9 px-3 text-right font-medium">Price</th>
                <th className="h-9 px-3 text-right font-medium">Recipe cost</th>
                <th className="h-9 px-3 text-right font-medium">Food cost %</th>
                <th className="h-9 px-4 text-right font-medium">Margin</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const healthy = r.foodCostPct <= 35;
                return (
                  <tr key={r.id} onClick={() => setSelected(r)} className="cursor-pointer border-b border-border last:border-0 hover:bg-accent/40">
                    <td className="px-4 py-2.5">
                      <div className="font-medium">{r.name}</div>
                      <div className="text-[11.5px] text-muted-foreground">{r.category}</div>
                    </td>
                    <td className="px-3 py-2.5 text-right num">{formatCurrency(r.price)}</td>
                    <td className="px-3 py-2.5 text-right num text-muted-foreground">{formatCurrency(r.cost)}</td>
                    <td className="px-3 py-2.5 text-right">
                      <span className={cn("inline-flex items-center gap-1 num font-medium", healthy ? "text-emerald-600" : "text-destructive")}>
                        {healthy ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                        {r.foodCostPct.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right num font-semibold">{r.margin.toFixed(0)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[420px]">
          {selected && (
            <div className="space-y-5">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <ChefHat className="h-4 w-4" /> {selected.name}
                </SheetTitle>
              </SheetHeader>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Price", value: formatCurrency(selected.price) },
                  { label: "Cost", value: formatCurrency(costOf(selected)) },
                  { label: "Margin", value: `${(((selected.price - costOf(selected)) / selected.price) * 100).toFixed(0)}%` },
                ].map((m) => (
                  <div key={m.label} className="rounded-lg border border-border p-2.5">
                    <div className="text-[11px] text-muted-foreground">{m.label}</div>
                    <div className="text-[15px] font-semibold num">{m.value}</div>
                  </div>
                ))}
              </div>
              <div>
                <div className="mb-2 text-[12.5px] font-semibold">Ingredients</div>
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {selected.lines.map((l) => (
                    <li key={l.ingredient} className="flex items-center justify-between p-3 text-[12.5px]">
                      <div>
                        <div className="font-medium">{l.ingredient}</div>
                        <div className="text-[11.5px] text-muted-foreground">{l.qty}</div>
                      </div>
                      <span className="num">{formatCurrency(l.unitCost)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
