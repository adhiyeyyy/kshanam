import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { authoringTemplate, sectionRules } from "@/lib/invitations/authoring";
import { DraftServiceError, getDraft } from "@/lib/invitations/drafts";
import { InvitationConfigurationError } from "@/lib/invitations/renderer";
import { DraftForm } from "../draft-form";

export default async function EditInvitationPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; published?: string }>;
}) {
  const { id } = await params;
  let draft;
  try { draft = await getDraft(id); }
  catch (error) {
    if (!(error instanceof DraftServiceError) && !(error instanceof z.ZodError) && !(error instanceof InvitationConfigurationError)) throw error;
    return <main><h1>Edit invitation</h1><p role="alert">{error instanceof DraftServiceError ? error.message : "This draft format is not supported by the current editor."}</p><Link href="/admin/invitations">Back to invitations</Link></main>;
  }
  if (!draft) notFound();
  const query = await searchParams;
  return <main><h1>Edit invitation</h1><p><Link href="/admin/invitations">Back to invitations</Link></p>
    {query.saved === "1" && <p role="status">Draft saved. Published content is unchanged.</p>}
    {query.published === "1" && <p role="status">Invitation published successfully. Live URL: <a className="break-all underline" href={`/invite/${draft.input.slug}`} target="_blank" rel="noopener noreferrer">/invite/{draft.input.slug}</a></p>}
    <DraftForm key={`${draft.id}-${draft.editCounter}`} initial={draft.input} id={draft.id} editCounter={draft.editCounter} draftVersionId={draft.draftVersionId} publishedVersionId={draft.publishedVersionId} templateName={authoringTemplate.name} media={draft.media} rules={[...sectionRules, ...(draft.input.templateVersion === 2 ? [{ type: "gallery" as const, mayDisable: true, position: "free" }] : [])]} />
  </main>;
}
