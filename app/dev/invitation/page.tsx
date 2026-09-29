import { notFound } from "next/navigation";
import { InvitationRenderer } from "@/lib/invitations/renderer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Development fixture", robots: { index: false, follow: false } };

export default async function DevelopmentInvitationPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const { invitationFixture, fixtureTemplate } = await import("@/fixtures/invitation");
  return <><p>Development fixture — fictional information, not a published invitation.</p>
    <InvitationRenderer data={invitationFixture} template={fixtureTemplate} /></>;
}
