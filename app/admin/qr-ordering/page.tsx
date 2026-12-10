"use client";

// QR codes for the public ordering page (app/menu/[tenantId]): one menu QR for the counter, plus
// one QR per table that opens the menu locked to dine-in at that table (?table=<label>) so the
// order lands on that table in the Floor Plan and Kitchen Display.

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { toast } from "sonner";
import { Copy, Download, Printer, QrCode } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client-api";
import type { TablesResponse } from "@/lib/tables-client";

interface QrCard {
  key: string;
  title: string;
  subtitle: string;
  url: string;
  image: string;
}

const QR_OPTS = { width: 480, margin: 1, errorCorrectionLevel: "M" as const };

async function makeCard(key: string, title: string, subtitle: string, url: string): Promise<QrCard> {
  return { key, title, subtitle, url, image: await QRCode.toDataURL(url, QR_OPTS) };
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Opens a print-only sheet of table tents — avoids printing the dashboard chrome around them. */
function printCards(cards: QrCard[]) {
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) {
    toast.error("Allow pop-ups for this site to print QR codes.");
    return;
  }
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Table QR codes</title><style>
    @page{margin:0} body{font-family:system-ui,sans-serif;margin:0;padding:12mm}
    .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}
    .card{border:1px solid #ddd;border-radius:12px;padding:20px;text-align:center;break-inside:avoid}
    .card img{width:220px;height:220px}
    h2{margin:8px 0 2px;font-size:22px} p{margin:0;color:#555;font-size:13px}
  </style></head><body><div class="grid">${cards
    .map((c) => `<div class="card"><img src="${c.image}" alt=""/><h2>${escapeHtml(c.title)}</h2><p>${escapeHtml(c.subtitle)}</p></div>`)
    .join("")}</div><script>window.onload=()=>{window.print()}</script></body></html>`);
  win.document.close();
}

export default function QrOrderingPage() {
  const [data, setData] = useState<TablesResponse | null>(null);
  const [menuCard, setMenuCard] = useState<QrCard | null>(null);
  const [tableCards, setTableCards] = useState<QrCard[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await api<TablesResponse>("/api/tables");
        setData(res);
        const base = `${window.location.origin}${res.menuPath}`;
        setMenuCard(await makeCard("menu", "Scan for our menu", "Order online · takeaway", base));
        if (res.qrTableOrdering) {
          setTableCards(
            await Promise.all(res.tables.map((t) => makeCard(t.id, `Table ${t.label}`, "Scan to order from your table", `${base}?table=${encodeURIComponent(t.label)}`))),
          );
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Couldn't load your QR codes.");
      }
    })();
  }, []);

  return (
    <AppShell section="QR Ordering">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="Tables & Floor"
          title="QR Ordering"
          description="Print these and place them at the counter and on each table. Orders go straight to your Orders and Kitchen screens."
          actions={tableCards.length ? [{ label: "Print all table QRs", icon: Printer, onClick: () => printCards(tableCards) }] : []}
        />

        {!data || !menuCard ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : (
          <>
            <section>
              <h2 className="mb-2.5 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">Menu QR · counter, flyers, door</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <QrTile card={menuCard} />
              </div>
            </section>

            <section>
              <h2 className="mb-2.5 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">Table QRs · dine-in self-ordering</h2>
              {data.tables.length === 0 ? (
                <EmptyState
                  title="No tables yet"
                  detail="Add your tables in Floor Plan and a QR code for each one appears here."
                  action={
                    <Link href="/admin/tables" className="inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-[12.5px] font-medium text-background">
                      Go to Floor Plan
                    </Link>
                  }
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {tableCards.map((c) => (
                    <QrTile key={c.key} card={c} />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}

function QrTile({ card }: { card: QrCard }) {
  const fileName = `${card.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-qr.png`;
  return (
    <div className="rounded-xl border border-border bg-surface p-4 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
      <img src={card.image} alt={`QR code: ${card.title}`} className="mx-auto h-40 w-40" />
      <div className="mt-2 flex items-center justify-center gap-1.5 text-[14px] font-semibold">
        <QrCode className="h-3.5 w-3.5 text-muted-foreground" />
        {card.title}
      </div>
      <p className="text-[11.5px] text-muted-foreground">{card.subtitle}</p>
      <div className="mt-3 flex justify-center gap-2">
        <a
          href={card.image}
          download={fileName}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-[12px] font-medium hover:bg-surface-muted"
        >
          <Download className="h-3.5 w-3.5" /> PNG
        </a>
        <Button
          variant="outline"
          className="h-8 px-2.5 text-[12px]"
          onClick={() => navigator.clipboard.writeText(card.url).then(() => toast.success("Link copied"), () => toast.error("Couldn't copy"))}
        >
          <Copy className="mr-1 h-3.5 w-3.5" /> Link
        </Button>
      </div>
    </div>
  );
}
