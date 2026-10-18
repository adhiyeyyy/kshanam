import type { Metadata } from "next";
import Link from "next/link";
import { Arrow } from "@/components/product/brand";
import { TemplateArt } from "@/components/product/template-art";

export const metadata: Metadata = { title: "The collection" };

export default function TemplatesPage() {
  return <main id="main-content" className="catalog page-width">
    <header className="catalog-heading"><p className="eyebrow">THE KSHANAM COLLECTION</p><h1>A feeling,<br /><em>before the first hello.</em></h1><p>Thoughtfully designed invitations for your kind of celebration.<br className="desktop-break" /> Begin with a design. Make it your own.</p></header>
    <div className="catalog-bar"><span>Our signature collection</span><span>1 design</span></div>
    <div className="catalog-grid"><article className="catalog-card"><Link href="/templates/ivory-botanical" aria-label="Preview Ivory Botanical v3" className="catalog-art"><TemplateArt compact /></Link>
      <div className="catalog-card-heading"><h2>Ivory Botanical v3</h2><span className="collection-label">SIGNATURE</span></div>
      <p>Ceremonial doors. Warm ivory. A story to unfold.</p>
      <div className="catalog-actions"><Link href="/templates/ivory-botanical" className="text-link">Preview invitation <Arrow /></Link><button type="button" className="ui-button button-secondary" disabled aria-describedby="enquiry-note">Enquire soon</button></div>
      <p id="enquiry-note" className="helper">Enquiries will open here when available.</p>
    </article><aside className="collection-note"><span className="small-rule" /><p className="eyebrow">GOOD THINGS TAKE CARE</p><h2>A collection<br />that grows thoughtfully.</h2><p>We’re beginning with one considered design. More stories, textures, and moods will follow.</p></aside></div>
  </main>;
}
