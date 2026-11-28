import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { royalSoundtrack } from "@/templates/ivory-botanical/v3/soundtrack";
import { ivoryCatalog } from "@/templates/catalog";
import { InvitationRenderer } from "@/lib/invitations/renderer";
import { invitationFixture, fixtureTemplate } from "@/fixtures/invitation";
import { templateDemoImages, type InvitationData } from "@/lib/invitations/schema";

export const metadata: Metadata = { title: "Ivory Botanical v3 preview" };

export default async function TemplatePreviewPage({ searchParams }: { searchParams: Promise<{ version?: string }> }) {
  const { version = "3" } = await searchParams;
  const selected = ivoryCatalog.find((item) => String(item.version) === version);
  if (!selected) notFound();
  const start = "2027-01-31T10:30:00+00:00";
  const data: InvitationData = { ...invitationFixture,
    metadata: { title: "Zayn & Nora", locale: "en-US", primaryEventId: "ceremony" },
    people: [
      { id: "asha", role: "partner", name: "Zayn", familyText: "Son of Mr. & Mrs. Malik\nB.E., M.S.\nData Scientist" },
      { id: "kiran", role: "partner", name: "Nora", familyText: "Daughter of Mr. & Mrs. Nasser\nMBBS, M.D\nPediatrician" },
    ],
    events: [{ id: "ceremony", title: "Wedding Ceremony", start, timezone: "Europe/London", venueId: "garden" }],
    venues: [{ id: "garden", name: "Grand Palace Hall", address: "City centre, London", mapUrl: "https://www.google.com/maps/search/?api=1&query=Grand%20Palace%20Hall%2C%20City%20centre%2C%20London" }],
    media: templateDemoImages.map((url, index) => ({ id: `photo-${index + 1}`, kind: "image", url, width: 1200, height: 848, alt: `Wedding moment ${index + 1}`, decorative: false })),
    audio: { url: royalSoundtrack.url, title: "Invitation music", enabled: true },
    sections: [...invitationFixture.sections.map((section) => {
      if (section.type === "countdown") return { ...section, enabled: true };
      if (section.type === "welcome") return { ...section, content: { heading: "Welcome", message: "We are honored to welcome you to the Wedding ceremony of Zayn & Nora As they begin their journey together in faith and love,\nwe thank you for being part of this blessed occasion ❤" } };
      if (section.type === "closing") return { ...section, content: { heading: "We can't wait to celebrate with you!", message: "Your love, blessings, and presence are the greatest gifts we could ever ask for." } };
      return section;
    }), { id: "gallery", type: "gallery", enabled: true, order: 45, content: { heading: "Wedding photographs", imageIds: templateDemoImages.map((_, index) => `photo-${index + 1}`) } }],
    story: {
      opening: { line: "We're getting married" },
      dateReveal: { heading: "Scratch to Reveal" },
      countdown: { heading: "Counting Down to Forever", target: start },
      program: { heading: "Program Timeline", events: [
        { title: "Guest Arrival", start: "2027-01-31T10:00:00Z", description: "We welcome you.. ❤", venue: "Grand Palace Hall" },
        { title: "Wedding Ceremony", start, description: "Your presence means a lot!", venue: "Grand Palace Hall" },
        { title: "Reception", start: "2027-02-02T19:30:00Z", description: "Join us to celebrate.", venue: "Grand Palace Hall" },
      ] },
      venue: { heading: "Venue", mapLabel: "View on Google Maps" },
      dressCode: { heading: "Dress Code", women: "Elegant formal attire in pastel or jewel tones", men: "Suit or traditional formal wear" },
      additionalEvents: { heading: "Pre-Wedding Events", events: [
        { title: "Mahendi", start: "2027-01-28T20:30:00Z", description: "At Bride's House", venue: "At Bride's House" },
        { title: "Haldi", start: "2027-01-29T20:00:00Z", description: "At Groom's House", venue: "At Groom's House" },
      ] },
      transportation: { heading: "Transportation", instructions: "Shuttle service will be available from the city center to the venue. Pickup point: Central Station at 3:30 PM." },
      accommodation: { heading: "Accommodation", information: "Special rates at The Grand Palace Hotel (5 min from venue). Use code WEDDING2026 when booking." },
      rsvp: { heading: "RSVP", attendanceQuestion: "Will you be attending?", guestNameLabel: "Your Name", messageLabel: "Your Message", submitLabel: "Send Message", acceptLabel: "Yes, I'll be there!", declineLabel: "Sorry, I can't make it" },
      closing: { heading: "We can't wait to celebrate with you!" },
    },
  };
  return <InvitationRenderer data={data} template={{ ...fixtureTemplate, version: selected.version }} />;
}
