"use client";

// "Share menu" — the public menu's QR code and link, in the restaurant's brand colours, with
// one-tap copy / open / download / print-poster / WhatsApp. Data from orycms/lib/share-info.ts
// (the outlet's public menu payload from the one backend). Opened from the Catalog page.

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, Copy, Download, ExternalLink, MessageCircle, Printer, QrCode, Share2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { getShareInfo } from "@/lib/share-info";
import { escapeHtml, qrImage, safeColor, safeLogo, type QrBrand } from "@/lib/qr-print";

type ShareInfo = QrBrand;

export function MenuShareDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [info, setInfo] = useState<ShareInfo | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || info) return;
    getShareInfo().then(
      async (data) => {
        const full = `${window.location.origin}${data.menuPath}`;
        setInfo(data);
        setUrl(full);
        setQr(await qrImage(full, data, 1024));
      },
      (err) => toast.error(err instanceof Error ? err.message : "Couldn't load your menu link."),
    );
  }, [open, info]);

  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      },
      () => toast.error("Couldn't copy — select the link and copy it manually."),
    );

  const share = async () => {
    try {
      await navigator.share({ title: `${info?.businessName} menu`, text: `See our menu and order online`, url });
    } catch {
      /* dismissed */
    }
  };

  const printPoster = () => {
    if (!info || !qr) return;
    const win = window.open("", "_blank", "width=720,height=960");
    if (!win) return toast.error("Allow pop-ups for this site to print the poster.");
    const primary = safeColor(info.colors.primary, "#111111");
    const dark = safeColor(info.colors.dark, "#111111");
    const logo = safeLogo(info.logo);
    const font = info.headingFont ? `"${info.headingFont.replace(/["<>]/g, "")}", ` : "";
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(info.businessName)} — menu QR</title>
${info.headingFont ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(info.headingFont)}:wght@600;700&display=swap">` : ""}
<style>
  @page{size:A5;margin:0}
  body{margin:0;font-family:system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .poster{width:148mm;min-height:210mm;margin:0 auto;display:flex;flex-direction:column;align-items:center;text-align:center;background:#fff}
  .top{width:100%;background:${dark};color:#fff;padding:14mm 10mm 10mm;box-sizing:border-box}
  .logo{width:22mm;height:22mm;border-radius:50%;object-fit:contain;background:#fff;margin-bottom:4mm}
  .mono{width:22mm;height:22mm;border-radius:50%;display:inline-grid;place-items:center;border:2px solid ${primary};color:${primary};background:#fff;font-weight:700;font-size:8mm;margin-bottom:4mm}
  h1{font-family:${font}Georgia,serif;font-size:11mm;margin:0;line-height:1.1}
  .tag{opacity:.75;margin-top:2mm;font-size:4mm}
  .qr{width:88mm;height:88mm;margin:12mm 0 6mm;padding:4mm;border:1.5mm solid ${primary};border-radius:6mm}
  .cta{font-family:${font}Georgia,serif;font-size:8mm;font-weight:700;color:${dark};margin:0}
  .sub{color:#555;font-size:4mm;margin-top:2mm}
</style></head><body><div class="poster">
  <div class="top">${logo ? `<img class="logo" src="${logo}" alt="">` : `<div class="mono">${escapeHtml(info.logoText || info.businessName.slice(0, 2))}</div>`}
    <h1>${escapeHtml(info.businessName)}</h1>${info.tagline ? `<div class="tag">${escapeHtml(info.tagline)}</div>` : ""}</div>
  <img class="qr" src="${qr}" alt="Menu QR code">
  <p class="cta">Scan for our menu</p>
  <div class="sub">Browse, order and pay at the counter — no app needed</div>
</div><script>window.onload=()=>setTimeout(()=>window.print(),400)</script></body></html>`);
    win.document.close();
  };

  const primary = info ? safeColor(info.colors.primary, "#111111") : "#111111";
  const dark = info ? safeColor(info.colors.dark, "#111111") : "#111111";
  const logo = info ? safeLogo(info.logo) : null;
  const canNativeShare = typeof navigator !== "undefined" && "share" in navigator;
  const fileName = `${(info?.businessName ?? "menu").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-menu-qr.png`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] w-[calc(100vw-2rem)] gap-0 overflow-y-auto overflow-x-hidden p-0 sm:max-w-[720px]">
        <div className="grid min-w-0 sm:grid-cols-[260px_minmax(0,1fr)]">
          {/* Brand preview — what customers scan */}
          <div className="flex flex-col items-center justify-center p-6 text-center sm:rounded-l-lg" style={{ background: dark, color: "#fff" }}>
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- base64 business logo
              <img src={logo} alt="" className="h-14 w-14 rounded-full bg-white object-contain" />
            ) : (
              <span className="grid h-14 w-14 place-items-center rounded-full border-2 bg-white text-[16px] font-bold" style={{ borderColor: primary, color: primary }}>
                {info?.logoText || "…"}
              </span>
            )}
            <div className="mt-2 text-[17px] font-semibold leading-tight" style={info?.headingFont ? { fontFamily: `"${info.headingFont}", serif` } : undefined}>
              {info?.businessName ?? " "}
            </div>
            {info?.tagline && <div className="text-[12px] text-white/70">{info.tagline}</div>}
            <div className="mt-5 rounded-2xl bg-white p-3" style={{ boxShadow: `0 0 0 4px ${primary}` }}>
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element -- generated data URL
                <img src={qr} alt="Menu QR code" className="h-40 w-40" />
              ) : (
                <div className="h-40 w-40 animate-pulse rounded-lg bg-black/10" />
              )}
            </div>
            <div className="mt-4 text-[14px] font-semibold">Scan for our menu</div>
            <div className="text-[11.5px] text-white/65">Browse &amp; order — no app needed</div>
          </div>

          {/* Actions */}
          <div className="min-w-0 space-y-5 p-6 pr-12 sm:pr-6">
            <DialogHeader className="text-left">
              <DialogTitle className="flex items-center gap-2 pr-6">
                <QrCode className="h-4 w-4" /> Share your menu
              </DialogTitle>
              <DialogDescription>
                Your live menu in your website&apos;s theme. Customers can browse and order — changes to Menu Items show up instantly.
              </DialogDescription>
            </DialogHeader>

            <div>
              <div className="mb-1.5 text-[12px] font-medium">Menu link</div>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-muted/50 p-1 pl-3">
                <code className="min-w-0 flex-1 truncate text-[12.5px]">{url || "…"}</code>
                <Button variant={copied ? "default" : "outline"} className="h-8 shrink-0 px-3 text-[12px]" onClick={copy} disabled={!url}>
                  {copied ? <Check className="mr-1 h-3.5 w-3.5" /> : <Copy className="mr-1 h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={url || undefined}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-3 text-[12.5px] font-medium text-background hover:opacity-90"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open menu
              </a>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`See our menu and order online: ${url}`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border px-3 text-[12.5px] font-medium hover:bg-surface-muted"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
              <a
                href={qr ?? undefined}
                download={fileName}
                aria-disabled={!qr}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border px-3 text-[12.5px] font-medium hover:bg-surface-muted"
              >
                <Download className="h-3.5 w-3.5" /> Download QR
              </a>
              <button
                onClick={printPoster}
                disabled={!qr}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border px-3 text-[12.5px] font-medium hover:bg-surface-muted disabled:opacity-50"
              >
                <Printer className="h-3.5 w-3.5" /> Print poster
              </button>
              {canNativeShare && (
                <button
                  onClick={share}
                  className="col-span-2 inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border px-3 text-[12.5px] font-medium hover:bg-surface-muted"
                >
                  <Share2 className="h-3.5 w-3.5" /> More sharing options
                </button>
              )}
            </div>

            <div className="rounded-lg border border-border bg-surface-muted/40 p-3 text-[12px] text-muted-foreground">
              Want guests to order to their table? Print a QR for each table in{" "}
              <Link href="/admin/floor" className="font-medium text-foreground underline underline-offset-2">
                Floor Plan (table QR codes)
              </Link>
              .
              {info?.sitePath && (
                <>
                  {" "}Your{" "}
                  <a href={info.sitePath} target="_blank" rel="noreferrer" className="font-medium text-foreground underline underline-offset-2">
                    website
                  </a>{" "}
                  links to this menu too.
                </>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
