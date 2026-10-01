import { notFound } from "next/navigation";
import { InvitationRenderer } from "@/lib/invitations/renderer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Development fixture", robots: { index: false, follow: false } };

export default async function DevelopmentInvitationPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const { invitationFixture, fixtureTemplate } = await import("@/fixtures/invitation");
  const preview = { ...invitationFixture,
    sections: invitationFixture.sections.map((section) => ({ ...section, enabled: true })),
  };
  return <div className="ivory-preview"><p className="ivory-preview-note">Development preview · fictional wedding</p>
    <InvitationRenderer data={preview} template={fixtureTemplate} /></div>;
}
