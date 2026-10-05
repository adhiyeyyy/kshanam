import { z } from "zod";

const text = z.string().trim().min(1).max(2000);
const heading = z.string().trim().min(1).max(300);
const note = z.string().trim().max(2000).optional();
const event = z.strictObject({ title: heading, start: z.iso.datetime({ offset: true }), description: text, venueId: z.literal("venue").optional(), venue: text.optional() }).refine((item) => Boolean(item.venueId || item.venue), "Supply a venue reference or venue text");
// Content only. Choreography and section sequence belong to the exact template.
export const storySchema = z.strictObject({
  opening: z.strictObject({ line: heading, familyLine: note }),
  letter: z.strictObject({ heading, secondaryParagraph: note }).optional(),
  dateReveal: z.strictObject({ heading, supportingLine: note }).optional(),
  countdown: z.strictObject({ heading: note, target: z.iso.datetime({ offset: true }) }).optional(),
  program: z.strictObject({ heading, events: z.array(event).min(1).max(20) }).optional(),
  venue: z.strictObject({ heading, note, mapLabel: heading }).optional(),
  dressCode: z.strictObject({ heading, women: text, men: text, note }).optional(),
  additionalEvents: z.strictObject({ heading, events: z.array(event).min(1).max(20) }).optional(),
  transportation: z.strictObject({ heading, instructions: text }).optional(),
  accommodation: z.strictObject({ heading, information: text, checkInOut: note }).optional(),
  gallery: z.strictObject({ heading: note }).optional(),
  rsvp: z.strictObject({ heading, attendanceQuestion: text, guestNameLabel: heading, messageLabel: heading, submitLabel: heading, acceptLabel: heading.optional(), declineLabel: heading.optional() }).optional(),
  closing: z.strictObject({ heading, signature: note }).optional(),
}).refine((value) => new TextEncoder().encode(JSON.stringify(value)).length <= 80000, "Story content must fit within 80 KB");
export type StoryContent = z.infer<typeof storySchema>;
export const storyDefaults: StoryContent = { opening: { line: "A moment, made forever", familyLine: "Together with our families" } };
