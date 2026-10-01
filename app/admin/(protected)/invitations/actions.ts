"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { defaultSections } from "@/lib/invitations/authoring";
import { DraftServiceError, saveDraft } from "@/lib/invitations/drafts";

export async function saveInvitation(id: string | null, _previous: { error: string }, form: FormData) {
  const text = (name: string) => form.get(name);
  const [templateId, version] = String(text("template") ?? "").split("@");
  const input = {
    customerName: text("customerName"), phone: text("phone"), email: text("email"), slug: text("slug"),
    templateId, templateVersion: Number(version), locale: text("locale"), timezone: text("timezone"),
    person1: text("person1"), person2: text("person2"), family1: text("family1"), family2: text("family2"),
    eventTitle: text("eventTitle"), date: text("date"), time: text("time"), venueName: text("venueName"),
    address: text("address"), mapUrl: text("mapUrl"), welcome: text("welcome"), closing: text("closing"),
    sections: defaultSections.map(({ type }) => ({ type, enabled: text(`${type}-enabled`) === "on", order: Number(text(`${type}-order`)) })),
  };
  let saved: string;
  try { saved = await saveDraft(input, id, Number(text("editCounter"))); }
  catch (error) {
    if (error instanceof z.ZodError) return { error: `Check these fields: ${[...new Set(error.issues.map((issue) => issue.path[0] ?? "draft"))].join(", ")}. Required sections and positions must be valid.` };
    if (error instanceof DraftServiceError) return { error: error.message };
    throw error; // Preserve Next.js Auth redirects and programming errors.
  }
  redirect(`/admin/invitations/${saved}?saved=1`);
}
