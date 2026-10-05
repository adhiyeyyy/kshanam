import Link from "next/link";
import { TemplateArt } from "@/components/product/template-art";

export const metadata = { title: "Studio templates" };

export default function AdminTemplatesPage() {
  return <main id="studio-main" className="studio-page"><header className="page-heading"><div><h1>Templates</h1><p>The design collection available in your studio.</p></div></header>
    <article className="studio-template-card"><TemplateArt /><div className="studio-template-copy"><span className="ui-badge badge-live">Available</span><h2>Ivory Botanical</h2><p>Warm ivory, soft botanical details, and a timeless serif composition.</p><p>v1 · Classic invitation<br />v2 · Images, gallery, and optional audio<br />v3 · Cinematic opening, date reveal, and story chapters</p><Link className="ui-button button-secondary" href="/templates/ivory-botanical" target="_blank" rel="noopener noreferrer">Preview design ↗</Link></div></article>
    <p className="helper" style={{ marginTop: 20 }}>Template configuration is managed by the product team.</p>
  </main>;
}
