import { z } from "zod";
import { bundledSoundtracks } from "../../templates/ivory-botanical/v3/soundtrack.ts";
import { storySchema } from "./story.ts";

export const templateDemoImages = [1, 2, 3, 4].map((index) => `/templates/ivory-botanical/v3/royal-grace/slide-${index}.jpg`);

const key = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(120);
const text = z.string().trim().min(1).max(2000);
const ids = z.array(key).min(1).max(100);
const publicUrl = z.url({ protocol: /^https$/ }).refine((value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return !url.username && !url.password && !url.search && !url.hash;
}, "Use an unsigned public HTTPS URL without credentials or query parameters");
const timezone = z.string().max(100).refine((value) => {
  try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; }
});
const locale = z.string().max(35).refine((value) => {
  try { return Intl.DateTimeFormat.supportedLocalesOf([value]).length === 1; } catch { return false; }
});
const baseSection = z.strictObject({ id: key, enabled: z.boolean(), order: z.int().min(0).max(1000) });

export const sectionSchemas = {
  hero: baseSection.extend({ type: z.literal("hero"), content: z.strictObject({ personIds: ids, eventId: key }) }),
  welcome: baseSection.extend({ type: z.literal("welcome"), content: z.strictObject({ heading: text, message: text }) }),
  countdown: baseSection.extend({ type: z.literal("countdown"), content: z.strictObject({ heading: text, eventId: key }) }),
  events: baseSection.extend({ type: z.literal("events"), content: z.strictObject({ heading: text, eventIds: ids }) }),
  locations: baseSection.extend({ type: z.literal("locations"), content: z.strictObject({ heading: text, venueIds: ids }) }),
  gallery: baseSection.extend({ type: z.literal("gallery"), content: z.strictObject({ heading: text, imageIds: z.array(key).max(20) }) }),
  closing: baseSection.extend({ type: z.literal("closing"), content: z.strictObject({ heading: text, message: text }) }),
} as const;
export const sectionSchema = z.discriminatedUnion("type", [
  sectionSchemas.hero, sectionSchemas.welcome, sectionSchemas.countdown,
  sectionSchemas.events, sectionSchemas.locations, sectionSchemas.closing, sectionSchemas.gallery,
]);
export type Section = z.infer<typeof sectionSchema>;
export type SectionType = Section["type"];

export const themeSchema = z.strictObject({
  background: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  surface: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  text: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  secondaryText: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  headingFont: z.enum(["serif", "sans-serif"]),
  bodyFont: z.enum(["serif", "sans-serif"]),
  radius: z.number().min(0).max(24),
  sectionGap: z.number().min(16).max(96),
  motion: z.literal("none"),
});
export type ThemeTokens = z.infer<typeof themeSchema>;
export const templatePinSchema = z.strictObject({ id: key, version: z.int().positive() });
export type TemplatePin = z.infer<typeof templatePinSchema>;

export const invitationSchema = z.strictObject({
  story: storySchema.optional(),
  metadata: z.strictObject({ title: text, locale, primaryEventId: key }),
  people: z.array(z.strictObject({ id: key, role: text, name: text, familyText: text.optional() })).min(1).max(100),
  events: z.array(z.strictObject({
    id: key, title: text, start: z.iso.datetime({ offset: true }),
    end: z.iso.datetime({ offset: true }).optional(), timezone, venueId: key.optional(), description: text.optional(),
  }).refine((event) => !event.end || Date.parse(event.end) >= Date.parse(event.start))).min(1).max(100),
  venues: z.array(z.strictObject({ id: key, name: text, address: text,
    mapUrl: z.url().refine((value) => {
      if (!URL.canParse(value)) return false;
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password;
    }, "Map links must use HTTPS without credentials").optional(),
  })).max(100),
  media: z.array(z.strictObject({
    id: key, kind: z.literal("image"), url: z.union([publicUrl, z.enum(templateDemoImages), z.string().regex(/^\/media\/[a-f0-9-]{36}\/[a-f0-9-]{36}$/)]), width: z.int().positive(), height: z.int().positive(),
    decorative: z.boolean(), alt: z.string().max(2000), caption: z.string().max(300).optional(),
  }).refine((image) => image.decorative ? image.alt === "" : image.alt.trim().length > 0)).max(100),
  audio: z.strictObject({ url: z.union([z.enum(bundledSoundtracks.map((track) => track.url)), z.string().regex(/^\/media\/[a-f0-9-]{36}\/[a-f0-9-]{36}$/)]), title: z.string().max(300), enabled: z.boolean() }).optional(),
  sections: z.array(sectionSchema).min(1).max(30),
  sharing: z.strictObject({ title: text, description: text, imageId: key.optional() }),
}).superRefine((data, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: "custom", message });
  for (const group of [data.people, data.events, data.venues, data.media, data.sections]) {
    if (new Set(group.map((item) => item.id)).size !== group.length) fail("Duplicate resource ID");
  }
  if (new Set(data.sections.map((s) => s.order)).size !== data.sections.length) fail("Duplicate section order");
  const people = new Set(data.people.map((p) => p.id));
  const events = new Set(data.events.map((e) => e.id));
  const media = new Set(data.media.map((m) => m.id));
  const venues = new Set(data.venues.map((v) => v.id));
  if (!events.has(data.metadata.primaryEventId)) fail("Missing primary event");
  for (const event of [...(data.story?.program?.events ?? []), ...(data.story?.additionalEvents?.events ?? [])]) if (event.venueId && !venues.has(event.venueId)) fail("Missing story venue");
  for (const event of data.events) if (event.venueId && !venues.has(event.venueId)) fail("Missing venue");
  if (data.sharing.imageId && !data.media.some((image) => image.id === data.sharing.imageId && !image.decorative)) fail("Missing meaningful sharing image");
  for (const section of data.sections) {
    const content = section.content;
    if ("eventId" in content && !events.has(content.eventId)) fail("Missing section event");
    for (const [references, allowed] of [
      ["personIds" in content ? content.personIds : [], people],
      ["imageIds" in content ? content.imageIds : [], media],
      ["eventIds" in content ? content.eventIds : [], events],
      ["venueIds" in content ? content.venueIds : [], venues],
    ] as const) {
      if (new Set(references).size !== references.length || references.some((id) => !allowed.has(id))) fail("Invalid section references");
    }
  }
});
export type InvitationData = z.infer<typeof invitationSchema>;
