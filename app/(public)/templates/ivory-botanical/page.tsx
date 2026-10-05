import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ivoryCatalog } from "@/templates/catalog";
import { storyDefaults } from "@/lib/invitations/story";
import { InvitationRenderer } from "@/lib/invitations/renderer";
import { invitationFixture, fixtureTemplate } from "@/fixtures/invitation";

export const metadata: Metadata = { title: "Ivory Botanical preview" };

export default async function TemplatePreviewPage({ searchParams }: { searchParams: Promise<{ version?: string }> }) {
  const { version = "1" } = await searchParams;
  const selected = ivoryCatalog.find((item) => String(item.version) === version);
  if (!selected) notFound();
  const data = selected.version === 3 ? { ...invitationFixture,
    sections: invitationFixture.sections.map((section) => section.type === "countdown" ? { ...section, enabled: true } : section), story: {
    ...storyDefaults,
    letter: { heading: "Dear ones, come closer", secondaryParagraph: "Come for the promises. Stay for the laughter and a long lunch beneath the trees." },
    dateReveal: { heading: "Keep this day for us", supportingLine: "A Sunday morning. A lifetime to follow." },
    countdown: { heading: "Until our paths become one", target: invitationFixture.events[0].start },
    venue: { heading: "Beneath the old trees", mapLabel: "Find the garden" },
    dressCode: { heading: "A little colour, a little celebration", women: "Light saris or flowing dresses.", men: "Linen shirts, kurtas, or a relaxed suit." },
    closing: { heading: "The day will be lovelier with you", signature: "With love, our families" },
  } } : invitationFixture;
  return <div id="main-content" className="template-demo">
    <nav className="demo-toolbar" aria-label="Template preview controls"><Link className="text-link" href="/templates">← Back to collection</Link><span>Ivory Botanical · v{selected.version} · {selected.label} <span className="ui-badge">Design example</span></span></nav>
    <p className="demo-disclaimer">Fictional names and celebration details, shown to help you explore the design.</p>
    <InvitationRenderer data={data} template={{ ...fixtureTemplate, version: selected.version }} />
  </div>;
}
