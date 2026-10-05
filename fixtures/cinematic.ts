import type { DraftInput } from "../lib/invitations/authoring.ts";
import { defaultSections } from "../lib/invitations/authoring.ts";

// Fictional DEV content. Never customer data or an automatic database seed.
export const cinematicDraft = {
  slug: "dev-test-ivory-v3-20261005", templateId: "ivory-botanical", templateVersion: 3,
  locale: "en-IN", timezone: "Asia/Kolkata", person1: "Asha", person2: "Kiran",
  family1: "The Menon family", family2: "The Rao family", eventTitle: "Wedding ceremony",
  date: "2030-11-10", time: "10:00", venueName: "The Fern Courtyard",
  address: "12 Garden Lane, Fort Kochi, Kerala 682001 · Fictional DEV venue",
  mapUrl: "https://www.google.com/maps?q=Fort+Kochi",
  welcome: "Some moments become the stories we tell forever. With the blessings of our families, we invite you to witness our wedding and share the first day of our next chapter.",
  closing: "Of all the things we will remember, it is the people beside us that will matter most. We look forward to finding you among them.",
  sections: [...defaultSections, { type: "gallery", enabled: true, order: 50 }],
  story: {
    opening: { line: "A moment, made forever", familyLine: "Together with the Menon & Rao families" },
    letter: { heading: "Dear ones, come closer", secondaryParagraph: "Come for the promises. Stay for the laughter, the long lunch, and a little dancing beneath the trees." },
    dateReveal: { heading: "Keep this day for us", supportingLine: "A Sunday morning. A lifetime to follow." },
    countdown: { heading: "Until our paths become one", target: "2030-11-10T10:00:00+05:30" },
    program: { heading: "The day, together", events: [
      { title: "Lunch in the courtyard", start: "2030-11-10T12:30:00+05:30", description: "A generous Kerala lunch and unhurried conversations.", venueId: "venue" },
      { title: "Welcome & morning tea", start: "2030-11-10T09:00:00+05:30", description: "Find a familiar face and settle in with a cup of tea.", venueId: "venue" },
      { title: "Wedding ceremony", start: "2030-11-10T10:00:00+05:30", description: "Our vows, surrounded by the people who brought us here.", venueId: "venue" },
    ] },
    venue: { heading: "Beneath the old trees", note: "The ceremony is outdoors. Step-free access is available through the east gate.", mapLabel: "Find the courtyard" },
    dressCode: { heading: "A little colour, a little celebration", women: "Light saris or flowing dresses; comfortable shoes for garden paths.", men: "Linen shirts, kurtas, or a relaxed suit.", note: "Soft sage, ivory, and warm earth tones are welcome. Wear what feels like you." },
    additionalEvents: { heading: "The evening before", events: [
      { title: "Welcome supper", start: "2030-11-09T18:30:00+05:30", description: "A quiet evening by the water, with music and shared plates.", venue: "The Lantern House · 8 River Road, Fort Kochi (fictional)" },
    ] },
    transportation: { heading: "The road to our day", instructions: "A shuttle leaves the Harbour Guesthouse at 8:30 AM and returns after lunch at 3:00 PM.\n\nFrom Kochi airport, allow 90 minutes by taxi. Limited parking is available beside the east gate." },
    accommodation: { heading: "Stay, and make a weekend of it", information: "Rooms are available at the fictional Harbour Guesthouse, a ten-minute walk from the courtyard. Please contact the hosts for the group booking details.", checkInOut: "Check-in: 2:00 PM on 9 November. Check-out: 11:00 AM on 11 November." },
    gallery: { heading: "The small moments that brought us here" },
    rsvp: { heading: "Save a seat beside us", attendanceQuestion: "Will you join our celebration?", guestNameLabel: "Your name", messageLabel: "A note for Asha & Kiran", submitLabel: "Send our reply" },
    closing: { heading: "The day will be lovelier with you", signature: "With love, the Menon & Rao families" },
  },
} satisfies DraftInput;
