"use server";

import { redirect } from "next/navigation.js";
import { z } from "zod";
import { requireAdminSurface } from "../../../../lib/admin/access.ts";
import { defaultSections } from "../../../../lib/invitations/authoring.ts";
import { DraftServiceError, saveDraft, publishDraft } from "../../../../lib/invitations/drafts.ts";

export type SaveState = { error: string; type?: "validation" | "conflict" | "server" };

export async function saveInvitation(id: string | null, _previous: SaveState, form: FormData): Promise<SaveState> {
  requireAdminSurface(); // Keep surface denials outside the handled save result.
  const text = (name: string) => form.get(name);
  const [templateId, version] = String(text("template") ?? "").split("@");
  const input = {
    slug: text("slug"),
    templateId, templateVersion: Number(version), locale: text("locale"), timezone: text("timezone"),
    person1: text("person1"), person2: text("person2"), family1: text("family1"), family2: text("family2"),
    eventTitle: text("eventTitle"), date: text("date"), time: text("time"), venueName: text("venueName"),
    address: text("address"), mapUrl: text("mapUrl"), welcome: text("welcome"), closing: text("closing"),
    sections: [...defaultSections, ...(Number(version) >= 2 ? [{ type: "gallery", enabled: true, order: 50 }] : [])].map(({ type }) => ({ type, enabled: text(`${type}-enabled`) === "on", order: Number(text(`${type}-order`)) })),
  };
  let saved: string;
  try {
    const payload = Number(version) === 3 ? { ...input, story: JSON.parse(String(text("story"))) } : input;
    saved = await saveDraft(payload, id, Number(text("editCounter")));
  }
  catch (error) {
    if (error instanceof SyntaxError) return { type: "validation", error: "Story content is invalid. Reload and try again." };
    if (error instanceof z.ZodError) return { type: "validation", error: `Check these fields: ${[...new Set(error.issues.map((issue) => issue.path[0] ?? "draft"))].join(", ")}. Required sections and positions must be valid.` };
    if (error instanceof DraftServiceError) return { type: error.code === "40001" || error.code === "PT409" ? "conflict" : "server", error: error.message };
    return { type: "server", error: "Unable to save this draft. Keep a copy of your changes and try again." };
  }
  redirect(`/admin/invitations/${saved}?saved=1`);
}

export async function publishInvitation(id: string, versionId: string, counter: number, _previous: SaveState, _form: FormData): Promise<SaveState> {
  requireAdminSurface();
  void _previous; void _form;
  try { await publishDraft(id, versionId, counter); }
  catch (error) {
    if (error instanceof z.ZodError) return { type: "validation", error: "Saved draft is invalid. Review and save it before publishing." };
    if (error instanceof DraftServiceError) return { type: error.code === "PT409" ? "conflict" : "server", error: error.message };
    return { type: "validation", error: "Unable to publish this draft. Review its content and exact template version, then try again." };
  }
  redirect(`/admin/invitations/${id}?published=1`);
}
