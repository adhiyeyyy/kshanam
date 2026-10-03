import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { DraftServiceError, getDraftPreview } from "@/lib/invitations/drafts";
import { InvitationConfigurationError, InvitationRenderer } from "@/lib/invitations/renderer";
import { PreviewShell } from "@/components/product/preview-shell";

export const metadata = { title: "Draft Preview", robots: { index: false, follow: false } };

export default async function DraftPreviewPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ canvas?: string }> }) {
  const { id } = await params;
  let preview;
  try { preview = await getDraftPreview(id); }
  catch (error) {
    if (!(error instanceof DraftServiceError) && !(error instanceof z.ZodError) && !(error instanceof InvitationConfigurationError)) throw error;
    return <main className="studio-page"><header className="page-heading"><h1>Draft Preview unavailable</h1></header>
      <p className="ui-notice notice-error" role="alert">{error instanceof DraftServiceError ? error.message : "This draft has invalid data or an unsupported template version. Return to the editor to review it."}</p>
      <Link className="ui-button button-secondary" href={`/admin/invitations/${id}`}>Back to editor</Link></main>;
  }
  if (!preview) notFound();
  if ((await searchParams).canvas === "1") return <InvitationRenderer data={preview.data} template={preview.template} />;
  return <PreviewShell id={id} />;
}
