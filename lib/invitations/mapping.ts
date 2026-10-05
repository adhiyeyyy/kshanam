import { sourceMediaSchema } from "./media-input.ts";
import { z } from "zod";
import { storySchema } from "./story.ts";
import { prepareInvitation } from "./renderer.ts";
import { draftInputSchema, sectionContent } from "./authoring.ts";

export const renderSourceSchema = z.object({
  story: storySchema.optional(),
  templateId: z.literal("ivory-botanical"), templateVersion: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  version: z.object({ title: z.string(), locale: z.string(), timezone: z.string(), welcome: z.string(), closing: z.string(), primaryEventKey: z.literal("primary") }),
  people: z.array(z.object({ key: z.enum(["person-1", "person-2"]), name: z.string(), role: z.literal("partner"), family: z.string().nullable() })).length(2),
  venues: z.array(z.object({ key: z.literal("venue"), name: z.string(), address: z.string(), mapUrl: z.string().nullable() })).length(1),
  events: z.array(z.object({ key: z.literal("primary"), title: z.string(), start: z.string(), timezone: z.string(), venueKey: z.literal("venue"), date: z.string(), time: z.string() })).length(1),
  sections: draftInputSchema.shape.sections,
  media: z.array(sourceMediaSchema).max(22).optional(),
});

export const storedDraftSchema = renderSourceSchema.extend({
  id: z.uuid(), slug: z.string(), editCounter: z.int().nonnegative(),
  draftVersionId: z.uuid().optional(), publishedVersionId: z.uuid().nullable().optional(),
});

export function draftToRenderModel(value: unknown) {
  const draft = renderSourceSchema.parse(value);
  const media = draft.media ?? [];
  const images = media.filter((m) => m.kind === "image" && m.enabled);
  const audio = media.find((m) => m.kind === "audio" && m.enabled);
  const data = {
    ...(draft.story ? { story: draft.story } : {}),
    metadata: { title: draft.version.title, locale: draft.version.locale, primaryEventId: draft.version.primaryEventKey },
    people: draft.people.map((p) => ({ id: p.key, role: p.role, name: p.name, ...(p.family ? { familyText: p.family } : {}) })),
    events: draft.events.map((e) => ({ id: e.key, title: e.title, start: e.start, timezone: e.timezone, venueId: e.venueKey })),
    venues: draft.venues.map((v) => ({ id: v.key, name: v.name, address: v.address, ...(v.mapUrl ? { mapUrl: v.mapUrl } : {}) })), media: images.map((m) => ({ id: m.id, kind: "image", url: m.url, width: m.width!, height: m.height!, decorative: false, alt: m.alt, ...(m.caption ? { caption: m.caption } : {}) })),
    ...(audio ? { audio: { url: audio.url, title: audio.caption ?? "Invitation audio", enabled: true } } : {}),
    sections: draft.sections.map((s) => ({ id: s.type, ...s, content: s.type === "gallery" ? { heading: "Our moments", imageIds: images.filter((m) => m.role === "gallery").sort((a,b) => a.order-b.order).map((m) => m.id) } : sectionContent(s.type, draft.people.map((p) => p.key), draft.version.primaryEventKey, draft.venues.map((v) => v.key), draft.version.welcome, draft.version.closing) })),
    sharing: { title: draft.version.title, description: draft.version.welcome, ...(images.find((m) => m.role === "hero") ? { imageId: images.find((m) => m.role === "hero")!.id } : {}) },
  };
  return prepareInvitation(data, { id: draft.templateId, version: draft.templateVersion }).data;
}

export function draftToForm(value: unknown) {
  const draft = storedDraftSchema.parse(value);
  draftToRenderModel(draft);
  const first = draft.people.find((p) => p.key === "person-1")!;
  const second = draft.people.find((p) => p.key === "person-2")!;
  return { id: draft.id, editCounter: draft.editCounter, draftVersionId: draft.draftVersionId, publishedVersionId: draft.publishedVersionId, media: draft.media ?? [], input: draftInputSchema.parse({
    ...(draft.story ? { story: draft.story } : {}),
    slug: draft.slug, templateId: draft.templateId, templateVersion: draft.templateVersion,
    locale: draft.version.locale, timezone: draft.version.timezone, person1: first.name, person2: second.name,
    family1: first.family ?? "", family2: second.family ?? "", eventTitle: draft.events[0].title,
    date: draft.events[0].date, time: draft.events[0].time, venueName: draft.venues[0].name,
    address: draft.venues[0].address, mapUrl: draft.venues[0].mapUrl ?? "", welcome: draft.version.welcome, closing: draft.version.closing, sections: draft.sections,
  }) };
}
