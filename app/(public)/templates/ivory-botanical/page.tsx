import type { Metadata } from "next";
import Link from "next/link";
import { InvitationRenderer } from "@/lib/invitations/renderer";
import { invitationFixture, fixtureTemplate } from "@/fixtures/invitation";

export const metadata: Metadata = { title: "Ivory Botanical preview" };

export default function TemplatePreviewPage() {
  return <div id="main-content" className="template-demo">
    <nav className="demo-toolbar" aria-label="Template preview controls"><Link className="text-link" href="/templates">← Back to collection</Link><span>Ivory Botanical <span className="ui-badge">Design example</span></span></nav>
    <p className="demo-disclaimer">Fictional names and celebration details, shown to help you explore the design.</p>
    <InvitationRenderer data={invitationFixture} template={fixtureTemplate} />
  </div>;
}
