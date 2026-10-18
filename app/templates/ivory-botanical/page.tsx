import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { referenceSoundtrack } from "@/templates/ivory-botanical/v3/soundtrack";
import { ivoryCatalog } from "@/templates/catalog";
import { storyDefaults } from "@/lib/invitations/story";
import { InvitationRenderer } from "@/lib/invitations/renderer";
import { invitationFixture, fixtureTemplate } from "@/fixtures/invitation";

export const metadata: Metadata = { title: "Ivory Botanical v3 preview" };

export default async function TemplatePreviewPage({ searchParams }: { searchParams: Promise<{ version?: string }> }) {
  const { version = "3" } = await searchParams;
  const selected = ivoryCatalog.find((item) => String(item.version) === version);
  if (!selected) notFound();
  const data = { ...invitationFixture,
    audio: { url: referenceSoundtrack.url, title: "Invitation music", enabled: true },
    sections: invitationFixture.sections.map((section) => section.type === "countdown" ? { ...section, enabled: true } : section), story: {
    ...storyDefaults,
    letter: { heading: "Dear ones, come closer", secondaryParagraph: "Come for the promises. Stay for the laughter and a long lunch beneath the trees." },
    dateReveal: { heading: "Keep this day for us", supportingLine: "A Sunday morning. A lifetime to follow." },
    countdown: { heading: "Until our paths become one", target: invitationFixture.events[0].start },
    venue: { heading: "Beneath the old trees", mapLabel: "Find the garden" },
    dressCode: { heading: "A little colour, a little celebration", women: "Light saris or flowing dresses.", men: "Linen shirts, kurtas, or a relaxed suit." },
    closing: { heading: "The day will be lovelier with you", signature: "With love, our families" },
  } };
  return <InvitationRenderer data={data} template={{ ...fixtureTemplate, version: selected.version }} />;
}
