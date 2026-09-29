import type { InvitationData, TemplatePin } from "../lib/invitations/schema.ts";

// Fictional development/test fixture only. Never a database seed or customer record.
export const fixtureTemplate = { id: "ivory-botanical", version: 1 } satisfies TemplatePin;
export const invitationFixture = {
  metadata: { title: "Asha and Kiran", locale: "en-IN", primaryEventId: "ceremony" },
  people: [{ id: "asha", role: "partner", name: "Asha" }, { id: "kiran", role: "partner", name: "Kiran" }],
  events: [{ id: "ceremony", title: "Wedding ceremony", start: "2030-11-10T10:00:00+05:30", timezone: "Asia/Kolkata", venueId: "garden" }],
  venues: [{ id: "garden", name: "Example Garden", address: "Fictional venue for development only" }],
  media: [],
  sections: [
    { id: "hero", type: "hero", enabled: true, order: 0, content: { personIds: ["asha", "kiran"], eventId: "ceremony" } },
    { id: "welcome", type: "welcome", enabled: true, order: 10, content: { heading: "Welcome", message: "Join us to celebrate our wedding." } },
    { id: "countdown", type: "countdown", enabled: false, order: 20, content: { heading: "Wedding date", eventId: "ceremony" } },
    { id: "events", type: "events", enabled: true, order: 30, content: { heading: "Celebration", eventIds: ["ceremony"] } },
    { id: "locations", type: "locations", enabled: true, order: 40, content: { heading: "Location", venueIds: ["garden"] } },
    { id: "closing", type: "closing", enabled: true, order: 50, content: { heading: "With love", message: "We look forward to seeing you." } },
  ],
  sharing: { title: "Asha and Kiran", description: "Fictional wedding invitation preview." },
} satisfies InvitationData;
