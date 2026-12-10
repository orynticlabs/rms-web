import QRCode from "qrcode";

// Branded QR codes, shared by the menu "Share menu" dialog, the Floor Plan's per-table QR panel
// and the QR Ordering page — every printed code carries the restaurant's own theme (logo, name,
// colours from GET /api/menu/share → orycms/lib/menu-brand.ts). Client-side only.

/** GET /api/menu/share */
export interface QrBrand {
  menuPath: string;
  sitePath: string | null;
  businessName: string;
  tagline: string;
  logo: string | null;
  logoText: string;
  colors: { primary: string; dark: string; surface: string };
  headingFont: string | null;
  phone: string | null;
}

export interface QrCard {
  key: string;
  /** Big line under the code, e.g. "Table 5". */
  title: string;
  /** Small line, e.g. "Scan to order · Window side". */
  subtitle: string;
  url: string;
  image: string;
}

const HEX = /^#([0-9a-f]{6})$/i;

/** QR modules must stay dark enough to scan — use the brand's dark colour only if it is. */
export function scannableDark(hex: string): string {
  const m = HEX.exec(hex);
  if (!m) return "#111111";
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.18 ? hex : "#111111";
}

export const safeColor = (hex: string | undefined, fallback: string) => (hex && HEX.test(hex) ? hex : fallback);
/** Only embed a logo we know is an inline image (it goes into a printed HTML document). */
export const safeLogo = (logo: string | null) => (logo && /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/.test(logo) ? logo : null);
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function qrImage(url: string, brand: QrBrand | null, width = 768): Promise<string> {
  return QRCode.toDataURL(url, {
    width,
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: scannableDark(brand?.colors.dark ?? "#111111"), light: "#ffffff" },
  });
}

/**
 * Opens a print sheet of branded table cards (2 per row). Page margins are zero so the browser
 * doesn't print its own URL/date header and footer.
 */
export function printQrCards(cards: QrCard[], brand: QrBrand | null): boolean {
  const win = window.open("", "_blank", "width=900,height=900");
  if (!win) return false;
  const primary = safeColor(brand?.colors.primary, "#111111");
  const dark = safeColor(brand?.colors.dark, "#111111");
  const logo = safeLogo(brand?.logo ?? null);
  const name = escapeHtml(brand?.businessName ?? "");
  const font = brand?.headingFont ? `"${brand.headingFont.replace(/["<>]/g, "")}", ` : "";
  const mark = logo
    ? `<img class="logo" src="${logo}" alt="">`
    : `<span class="mono">${escapeHtml(brand?.logoText || (brand?.businessName ?? "").slice(0, 2))}</span>`;

  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${name} — table QR codes</title>
${brand?.headingFont ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(brand.headingFont)}:wght@600;700&display=swap">` : ""}
<style>
  @page{margin:0}
  body{margin:0;padding:10mm;font-family:system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8mm}
  .card{border:1px solid #ddd;border-radius:6mm;overflow:hidden;text-align:center;break-inside:avoid}
  .top{background:${dark};color:#fff;padding:5mm;display:flex;align-items:center;justify-content:center;gap:3mm}
  .logo{height:10mm;max-width:24mm;object-fit:contain;background:#fff;border-radius:2mm;padding:1mm}
  .mono{width:10mm;height:10mm;border-radius:50%;display:inline-grid;place-items:center;background:#fff;color:${primary};font-weight:700;font-size:4mm}
  .name{font-family:${font}Georgia,serif;font-size:5mm;font-weight:700}
  .qr{width:58mm;height:58mm;margin:6mm auto 3mm;padding:2mm;border:1mm solid ${primary};border-radius:4mm;display:block}
  h2{font-family:${font}Georgia,serif;margin:0;font-size:8mm;color:${dark}}
  p{margin:1mm 0 6mm;color:#555;font-size:3.5mm}
</style></head><body><div class="grid">${cards
    .map(
      (c) =>
        `<div class="card"><div class="top">${mark}<span class="name">${name}</span></div><img class="qr" src="${c.image}" alt=""><h2>${escapeHtml(c.title)}</h2><p>${escapeHtml(c.subtitle)}</p></div>`,
    )
    .join("")}</div><script>window.onload=()=>setTimeout(()=>window.print(),400)</script></body></html>`);
  win.document.close();
  return true;
}
