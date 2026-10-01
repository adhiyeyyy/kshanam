import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { DraftServiceError, getDraftPreview } from "@/lib/invitations/drafts";
import { InvitationConfigurationError, InvitationRenderer } from "@/lib/invitations/renderer";

export const metadata = { title: "Draft Preview", robots: { index: false, follow: false } };

export default async function DraftPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let preview;
  try { preview = await getDraftPreview(id); }
  catch (error) {
    if (!(error instanceof DraftServiceError) && !(error instanceof z.ZodError) && !(error instanceof InvitationConfigurationError)) throw error;
    return <main><h1>Draft Preview unavailable</h1>
      <p role="alert">{error instanceof DraftServiceError ? error.message : "This draft has invalid data or an unsupported template version. Return to the editor to review it."}</p>
      <Link href={`/admin/invitations/${id}`}>Back to editor</Link></main>;
  }
  if (!preview) notFound();
  return <div>
    <nav aria-label="Private preview controls" className="flex flex-wrap items-center justify-between gap-4 border-b bg-white p-4">
      <p><strong>Draft Preview</strong> · Saved changes are not live.</p>
      <Link href={`/admin/invitations/${id}`} prefetch={false} className="inline-flex min-h-11 items-center focus-visible:outline-2 focus-visible:outline-offset-2">Back to editor</Link>
    </nav>
    <InvitationRenderer data={preview.data} template={preview.template} />
  </div>;
}
