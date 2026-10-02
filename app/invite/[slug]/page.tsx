import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedInvitation } from "@/lib/invitations/published";
import { InvitationRenderer } from "@/lib/invitations/renderer";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const invitation = await getPublishedInvitation((await params).slug);
  if (!invitation) notFound();
  const title = invitation.data.sharing.title.slice(0, 160);
  const description = invitation.data.sharing.description.replace(/\s+/g, " ").slice(0, 300);
  return { title: { absolute: title }, description, robots: { index: false, follow: false },
    openGraph: { title, description, type: "website" }, twitter: { card: "summary", title, description } };
}

export default async function InvitationPage({ params }: Props) {
  const invitation = await getPublishedInvitation((await params).slug);
  if (!invitation) notFound();
  return <InvitationRenderer data={invitation.data} template={invitation.template} />;
}
