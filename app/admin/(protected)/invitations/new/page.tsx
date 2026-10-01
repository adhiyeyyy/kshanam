import Link from "next/link";
import { requireAdminSurface } from "@/lib/admin/access";
import { authoringTemplate, defaultSections, sectionRules, type DraftInput } from "@/lib/invitations/authoring";
import { DraftForm } from "../draft-form";

export default async function NewInvitationPage() {
  requireAdminSurface();
  const initial: DraftInput = {
    customerName: "", phone: "", email: "", slug: "", templateId: authoringTemplate.id as "ivory-botanical", templateVersion: 1,
    locale: "en-IN", timezone: "Asia/Kolkata", person1: "", person2: "", family1: "", family2: "",
    eventTitle: "Wedding ceremony", date: "", time: "", venueName: "", address: "", mapUrl: "", welcome: "", closing: "", sections: defaultSections,
  };
  return <main><h1>New invitation</h1><p><Link href="/admin/invitations">Back to invitations</Link></p>
    <p>Save an editable draft. Nothing is published.</p>
    <DraftForm initial={initial} templateName={authoringTemplate.name} rules={sectionRules} />
  </main>;
}
