import { Emblem } from "./brand";

// Original static illustration of the existing template; no guest media or remote images.
export function TemplateArt({ compact = false }: { compact?: boolean }) {
  return <div className={`template-art${compact ? " template-art-compact" : ""}`} role="img" aria-label="Ivory Botanical invitation example: Asha and Kiran, framed by fine gold arches">
    <div className="art-shadow-paper" aria-hidden="true" />
    <div className="art-paper" aria-hidden="true">
      <Emblem className="art-emblem" />
      <p className="art-overline">TOGETHER WITH OUR FAMILIES</p>
      <p className="art-names">Asha <span>&amp;</span> Kiran</p>
      <p className="art-message">invite you to celebrate<br />a beautiful beginning</p>
      <div className="art-rule" />
      <p className="art-date">10 NOVEMBER 2030</p>
      <p className="art-bottom">WITH LOVE, ALWAYS</p>
    </div>
    <span className="art-label">IVORY BOTANICAL V3 · DESIGN EXAMPLE</span>
  </div>;
}
