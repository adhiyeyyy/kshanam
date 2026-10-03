import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { authoringTemplate, sectionRules } from "@/lib/invitations/authoring";
import { DraftServiceError, getDraft } from "@/lib/invitations/drafts";
import { InvitationConfigurationError } from "@/lib/invitations/renderer";
import { DraftForm } from "../draft-form";

export const metadata = { title: "Edit invitation" };

export default async function EditInvitationPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; published?: string }>;
}) {
  const { id } = await params;
  let draft;
  try { draft = await getDraft(id); }
  catch (error) {
    if (!(error instanceof DraftServiceError) && !(error instanceof z.ZodError) && !(error instanceof InvitationConfigurationError)) throw error;
    return <main id="studio-main" className="studio-page"><header className="page-heading"><h1>Edit invitation</h1></header><p role="alert" className="ui-notice notice-error">{error instanceof DraftServiceError ? error.message : "This draft format is not supported by the current editor."}</p><Link className="ui-button button-secondary" href="/admin/invitations">Back to invitations</Link></main>;
  }
  if (!draft) notFound();
  const query = await searchParams;
  return <main id="studio-main" className="studio-page"><p className="page-overline"><Link href="/admin/invitations">← Invitations</Link></p><header className="page-heading"><div><h1>{draft.input.person1} &amp; {draft.input.person2}</h1><p>Edit invitation · Your saved draft is private until published.</p></div><span className="ui-badge badge-draft">Working draft</span></header>
    {query.saved === "1" && <p role="status" className="ui-notice notice-success">Draft saved. Published content is unchanged.</p>}
    {query.published === "1" && <p role="status" className="ui-notice notice-success">Invitation published successfully. Live URL: <a href={`/invite/${draft.input.slug}`} target="_blank" rel="noopener noreferrer">/invite/{draft.input.slug}</a></p>}
    <DraftForm key={`${draft.id}-${draft.editCounter}`} initial={draft.input} id={draft.id} editCounter={draft.editCounter} draftVersionId={draft.draftVersionId} publishedVersionId={draft.publishedVersionId} templateName={authoringTemplate.name} media={draft.media} rules={[...sectionRules, ...(draft.input.templateVersion === 2 ? [{ type: "gallery" as const, mayDisable: true, position: "free" }] : [])]} />
  </main>;
}
