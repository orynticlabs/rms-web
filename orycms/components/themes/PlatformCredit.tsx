// Platform credit shown at the very bottom of every theme page. It is rendered by the
// ThemeRenderer itself (not by a theme section), so customers can't edit, hide or reorder it;
// only the business name comes from their settings. Removed only on Custom/Enterprise plans
// (canRemovePlatformCredit), decided on the server.

export const PLATFORM_CREDIT = { name: "Oryntic Labs Private Limited", url: "https://orynticlabs.com" } as const;

export function PlatformCredit({ businessName }: { businessName: string }) {
  return (
    <div className="px-5 py-4 text-center text-[12px]" style={{ background: "var(--t-dark)", color: "rgba(255,255,255,0.6)", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
      © {new Date().getFullYear()} {businessName}. Developed by{" "}
      <a href={PLATFORM_CREDIT.url} target="_blank" rel="noopener" className="font-semibold text-white/85 underline-offset-2 hover:underline">
        {PLATFORM_CREDIT.name}
      </a>
    </div>
  );
}
