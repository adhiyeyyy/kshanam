import type { InvitationData, TemplatePin } from "../lib/invitations/schema.ts";

// Fictional development/test fixture only. Never a database seed or customer record.
export const fixtureTemplate = { id: "ivory-botanical", version: 1 } satisfies TemplatePin;
export const invitationFixture = {
  metadata: { title: "Asha and Kiran", locale: "en-IN", primaryEventId: "ceremony" },
  people: [{ id: "asha", role: "partner", name: "Asha" }, { id: "kiran", role: "partner", name: "Kiran" }],
  events: [{ id: "ceremony", title: "Wedding ceremony", start: "2030-11-10T10:00:00+05:30", timezone: "Asia/Kolkata", venueId: "garden", description: "An intimate morning of promises, surrounded by the people we love. Please join us for lunch after the ceremony." }],
  venues: [{ id: "garden", name: "Example Garden", address: "Fictional venue for development only", mapUrl: "https://www.google.com/maps" }],
  media: [],
  sections: [
    { id: "hero", type: "hero", enabled: true, order: 0, content: { personIds: ["asha", "kiran"], eventId: "ceremony" } },
    { id: "welcome", type: "welcome", enabled: true, order: 10, content: { heading: "A beautiful beginning", message: "With full hearts and the blessings of our families, we invite you to share in our joy as we begin this new chapter together." } },
    { id: "countdown", type: "countdown", enabled: false, order: 20, content: { heading: "Until we say I do", eventId: "ceremony" } },
    { id: "events", type: "events", enabled: true, order: 30, content: { heading: "Celebration", eventIds: ["ceremony"] } },
    { id: "locations", type: "locations", enabled: true, order: 40, content: { heading: "Location", venueIds: ["garden"] } },
    { id: "closing", type: "closing", enabled: true, order: 50, content: { heading: "With love", message: "Your presence will make our day all the more beautiful. We cannot wait to celebrate with you." } },
  ],
  sharing: { title: "Asha and Kiran", description: "Fictional wedding invitation preview." },
} satisfies InvitationData;
