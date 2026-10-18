import Link from "next/link";
import { TemplateArt } from "@/components/product/template-art";
import { ivoryCatalog } from "@/templates/catalog";

export const metadata = { title: "Studio templates" };

export default function AdminTemplatesPage() {
  return <main id="studio-main" className="studio-page"><header className="page-heading"><div><h1>Templates</h1><p>The design collection available in your studio.</p></div></header>
    {ivoryCatalog.map((template) => <article key={template.version} className="studio-template-card"><TemplateArt /><div className="studio-template-copy"><span className="ui-badge badge-live">Available · v{template.version}</span><h2>Ivory Botanical v{template.version} · {template.label}</h2><p>{template.description}</p><div className="action-group"><Link className="ui-button button-secondary" href={`/templates/ivory-botanical?version=${template.version}`} target="_blank" rel="noopener noreferrer">Preview v{template.version} ↗</Link><Link className="ui-button button-primary" href={`/admin/invitations/new?template=ivory-botanical@${template.version}`}>Use this design</Link></div></div></article>)}
    <p className="helper" style={{ marginTop: 20 }}>Template configuration is managed by the product team.</p>
  </main>;
}
