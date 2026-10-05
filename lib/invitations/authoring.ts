import { z } from "zod";
import { storySchema } from "./story.ts";
import { invitationSchema, type SectionType } from "./schema.ts";
import { prepareInvitation } from "./renderer.ts";
import { TemplateRegistry } from "../../templates/registry.ts";
import { SectionRegistry } from "../../sections/registry.ts";

export const authoringTemplate = TemplateRegistry.find((item) => item.id === "ivory-botanical" && item.version === 1)!;
export const defaultSections = authoringTemplate.supportedSections.map((type) => ({
  type, enabled: true, order: type === "closing" ? 1000 : SectionRegistry[type].defaultOrder,
}));
export const sectionRules = authoringTemplate.supportedSections.map((type) => ({ type,
  mayDisable: SectionRegistry[type].mayDisable, position: SectionRegistry[type].position,
}));
const required = (max: number) => z.string().trim().min(1).max(max);
const reserved = new Set(["admin", "api", "templates", "invite", "dev", "login", "new", "auth", "assets", "public", "_next"]);
export const slugSchema = z.string().min(3).max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .refine((slug) => !reserved.has(slug), "This slug is reserved");
const sectionConfig = z.strictObject({ type: z.enum(["hero", "welcome", "countdown", "events", "locations", "closing", "gallery"]),
  enabled: z.boolean(), order: z.int().min(0).max(1000) });
export const draftInputSchema = z.strictObject({
  story: storySchema.optional(),
  slug: slugSchema,
  templateId: z.literal("ivory-botanical"), templateVersion: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  locale: invitationSchema.shape.metadata.shape.locale, timezone: invitationSchema.shape.events.element.shape.timezone,
  person1: required(140), person2: required(140), family1: z.string().trim().max(2000), family2: z.string().trim().max(2000),
  eventTitle: required(300), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  venueName: required(300), address: required(2000),
  mapUrl: z.union([invitationSchema.shape.venues.element.shape.mapUrl.unwrap().max(2048).refine((s) => {
    if (!URL.canParse(s)) return false;
    const url = new URL(s);
    return ["www.google.com", "google.com", "maps.google.com", "maps.app.goo.gl", "goo.gl"].includes(url.hostname)
      && (url.hostname === "maps.app.goo.gl" || url.hostname === "maps.google.com" || url.pathname === "/maps" || url.pathname.startsWith("/maps/"));
  }, "Use an HTTPS Google Maps URL"), z.literal("")]),
  welcome: required(2000), closing: required(2000), sections: z.array(sectionConfig).min(6).max(7),
}).superRefine((input, ctx) => {
  if ((input.templateVersion === 3) !== Boolean(input.story)) ctx.addIssue({ code: "custom", path: ["story"], message: "Story content is required only for Ivory v3." });
  try { eventInstant(input.date, input.time, input.timezone); }
  catch { ctx.addIssue({ code: "custom", path: ["date"], message: "Use a valid date/time in the selected timezone; ambiguous daylight-saving times are not supported." }); }
  const count = input.templateVersion >= 2 ? 7 : 6;
  if (input.sections.length !== count || (input.templateVersion === 1 && input.sections.some((s) => s.type === "gallery")) || new Set(input.sections.map((s) => s.type)).size !== count || new Set(input.sections.map((s) => s.order)).size !== count
    || input.sections.some((s) => (!SectionRegistry[s.type].mayDisable && !s.enabled)
      || (SectionRegistry[s.type].position === "first" && s.order !== 0)
      || (SectionRegistry[s.type].position === "last" && s.order !== 1000)
      || (SectionRegistry[s.type].position === "free" && (s.order === 0 || s.order === 1000)))) {
    ctx.addIssue({ code: "custom", path: ["sections"], message: "Use unique section positions; hero/events are required, hero is first and closing is last." });
  }
});
export type DraftInput = z.infer<typeof draftInputSchema>;
export type SectionConfig = DraftInput["sections"][number];

// Native Intl handles offset changes; round-trip checks reject invalid dates and
// missing/ambiguous DST wall times rather than silently changing an admin's time.
export function eventInstant(date: string, time: string, timezone: string): string {
  const wall = `${date}T${time}:00`;
  const utc = Date.parse(`${wall}Z`);
  if (!Number.isFinite(utc) || new Date(utc).toISOString().slice(0, 19) !== wall) throw new Error("Invalid date");
  const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  const local = (instant: number) => {
    const p = Object.fromEntries(formatter.formatToParts(instant).map((part) => [part.type, part.value]));
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
  };
  let instant = utc;
  for (let i = 0; i < 3; i++) instant += utc - Date.parse(`${local(instant)}Z`);
  if (local(instant) !== wall || [-3600000, -1800000, 1800000, 3600000].some((offset) => local(instant + offset) === wall)) throw new Error("Invalid wall time");
  return new Date(instant).toISOString();
}

const headings: Record<SectionType, string> = { hero: "", gallery: "Our moments", welcome: "Welcome", countdown: "Until we say I do", events: "Celebration", locations: "Location", closing: "With love" };
export function sectionContent(type: SectionType, people: string[], event: string, venues: string[], welcome: string, closing: string) {
  switch (type) {
    case "gallery": return { heading: headings[type], imageIds: [] };
    case "hero": return { personIds: people, eventId: event };
    case "welcome": return { heading: headings[type], message: welcome };
    case "countdown": return { heading: headings[type], eventId: event };
    case "events": return { heading: headings[type], eventIds: [event] };
    case "locations": return { heading: headings[type], venueIds: venues };
    case "closing": return { heading: headings[type], message: closing };
  }
}

export function validateDraft(input: unknown) {
  const data = draftInputSchema.parse(input);
  const startAt = eventInstant(data.date, data.time, data.timezone);
  // Apply the unchanged template/section engine rules before any persistence.
  prepareInvitation({
    ...(data.story ? { story: data.story } : {}),
    metadata: { title: `${data.person1} and ${data.person2}`, locale: data.locale, primaryEventId: "primary" },
    people: [{ id: "person-1", role: "partner", name: data.person1 }, { id: "person-2", role: "partner", name: data.person2 }],
    events: [{ id: "primary", title: data.eventTitle, start: startAt, timezone: data.timezone, venueId: "venue" }],
    venues: [{ id: "venue", name: data.venueName, address: data.address, ...(data.mapUrl ? { mapUrl: data.mapUrl } : {}) }], media: [],
    sections: data.sections.map((s) => ({ id: s.type, ...s, content: sectionContent(s.type, ["person-1", "person-2"], "primary", ["venue"], data.welcome, data.closing) })),
    sharing: { title: `${data.person1} and ${data.person2}`, description: data.welcome },
  }, { id: data.templateId, version: data.templateVersion });
  return { ...data, startAt };
}
