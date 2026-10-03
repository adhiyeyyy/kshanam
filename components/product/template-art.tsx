import { Emblem } from "./brand";

// Original static illustration of the existing template; no guest media or remote images.
export function TemplateArt({ compact = false }: { compact?: boolean }) {
  return <div className={`template-art${compact ? " template-art-compact" : ""}`} role="img" aria-label="Ivory Botanical invitation example: Asha and Kiran, framed by delicate botanical linework">
    <div className="art-shadow-paper" aria-hidden="true" />
    <div className="art-paper" aria-hidden="true">
      <svg className="art-branch art-branch-left" viewBox="0 0 100 220" fill="none">
        <path d="M28 216C42 170 65 90 72 8M43 166C18 158 10 134 12 120c20 2 33 25 31 46ZM51 139c28 0 41-19 40-34-23 1-37 15-40 34ZM59 103C36 93 31 76 33 62c19 5 31 21 26 41ZM66 72C86 62 94 43 89 31c-18 7-26 23-23 41ZM71 35C56 25 57 10 65 4c12 10 14 20 6 31Z" stroke="currentColor" strokeWidth=".8" />
      </svg>
      <svg className="art-branch art-branch-right" viewBox="0 0 100 220" fill="none">
        <path d="M28 216C42 170 65 90 72 8M43 166C18 158 10 134 12 120c20 2 33 25 31 46ZM51 139c28 0 41-19 40-34-23 1-37 15-40 34ZM59 103C36 93 31 76 33 62c19 5 31 21 26 41ZM66 72C86 62 94 43 89 31c-18 7-26 23-23 41Z" stroke="currentColor" strokeWidth=".8" />
      </svg>
      <Emblem className="art-emblem" />
      <p className="art-overline">TOGETHER WITH OUR FAMILIES</p>
      <p className="art-names">Asha <span>&amp;</span> Kiran</p>
      <p className="art-message">invite you to celebrate<br />a beautiful beginning</p>
      <div className="art-rule" />
      <p className="art-date">10 NOVEMBER 2030</p>
      <p className="art-bottom">WITH LOVE, ALWAYS</p>
    </div>
    <span className="art-label">IVORY BOTANICAL · DESIGN EXAMPLE</span>
  </div>;
}
