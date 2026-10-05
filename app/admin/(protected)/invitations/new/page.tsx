import { storyDefaults } from "@/lib/invitations/story";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ivoryCatalog } from "@/templates/catalog";
import { requireAdminSurface } from "@/lib/admin/access";
import { authoringTemplate, defaultSections, sectionRules, type DraftInput } from "@/lib/invitations/authoring";
import { DraftForm } from "../draft-form";

export const metadata = { title: "New invitation" };

export default async function NewInvitationPage({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  requireAdminSurface();
  const { template = "ivory-botanical@3" } = await searchParams;
  const selected = ivoryCatalog.find((item) => template === `ivory-botanical@${item.version}`);
  if (!selected) notFound();
  const initial: DraftInput = {
    slug: "", templateId: authoringTemplate.id as "ivory-botanical", templateVersion: selected.version, ...(selected.version === 3 ? { story: storyDefaults } : {}),
    locale: "en-IN", timezone: "Asia/Kolkata", person1: "", person2: "", family1: "", family2: "",
    eventTitle: "Wedding ceremony", date: "", time: "", venueName: "", address: "", mapUrl: "", welcome: "", closing: "", sections: [...defaultSections, ...(selected.version >= 2 ? [{ type: "gallery" as const, enabled: true, order: 50 }] : [])],
  };
  return <main id="studio-main" className="studio-page"><p className="page-overline"><Link href="/admin/invitations">← Invitations</Link></p><header className="page-heading"><div><h1>New invitation</h1><p>A new story, starting with the details.</p></div><span className="ui-badge badge-draft">New draft</span></header>
    <p className="ui-notice">Save an editable draft. Nothing is published. Photos and audio can be added after the first save.</p>
    <DraftForm initial={initial} templateName={authoringTemplate.name} templateOptions={ivoryCatalog} rules={[...sectionRules, { type: "gallery", mayDisable: true, position: "free" }]} />
  </main>;
}
