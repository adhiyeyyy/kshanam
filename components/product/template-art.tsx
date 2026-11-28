// The catalog uses the same opening artwork as the selectable v3 invitation.
export function TemplateArt({ compact = false }: { compact?: boolean }) {
  return <div className={`template-art${compact ? " template-art-compact" : ""}`} role="img" aria-label="Ivory Botanical v3: embossed sage doors and an ivory Tap to Open plaque">
    {/* eslint-disable-next-line @next/next/no-img-element -- Static template artwork, with no customer media. */}
    <img src="/templates/ivory-botanical/v3/royal-grace/opening-poster.jpg" alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center" }} />
    <span className="art-label">IVORY BOTANICAL V3 · DESIGN EXAMPLE</span>
  </div>;
}
