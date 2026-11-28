import { createElement as h, type ReactNode } from "react";
import { Countdown } from "../../../components/invitation/countdown.ts";
import { CeremonialOpening, DateReveal, SaveDate, StoryAudio, StoryExperience, StoryPhotos } from "./experience.ts";
import type { TemplateRenderProps } from "../../contracts.ts";
import type { StoryContent } from "../../../lib/invitations/story.ts";

const artwork = "/templates/ivory-botanical/v3/royal-grace/";
const mark = (name: string, className = "story-icon") => h("img", { src: artwork + name + ".svg", alt: "", className, "aria-hidden": true });
const rule = () => h("div", { className: "story-rule", "aria-hidden": true }, h("span"), mark("tiny-heart", "story-tiny-heart"), h("span"));
const icons: Record<string, string> = { program: "clock", venue: "pin", dress: "shirt", additional: "party", transport: "car", stay: "hotel", gifts: "gift", rsvp: "mail" };
function chapter(id: string, heading: string | undefined, body: ReactNode) {
  return h("section", { key: id, id: `v3-${id}`, tabIndex: -1, className: `story-chapter story-${id}`, "data-chapter": id,
    "aria-labelledby": heading ? `v3-${id}-heading` : undefined },
    mark("divider", "story-divider"), icons[id] && mark(icons[id]),
    heading && h("h2", { id: `v3-${id}-heading`, tabIndex: -1 }, heading), rule(), body);
}
export function orderedStoryEvents(events: NonNullable<StoryContent["program"]>["events"]) {
  return [...events].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

export function IvoryBotanicalStory({ data, sections }: TemplateRenderProps) {
  const story = data.story!;
  const primary = data.events.find((event) => event.id === data.metadata.primaryEventId)!;
  const hero = sections.find((section) => section.type === "hero")!;
  const partners = hero.type === "hero" ? hero.content.personIds.map((id) => data.people.find((person) => person.id === id)!) : data.people;
  const couple = partners.map((person) => person.name).join(" & ");
  const enabled = (type: string) => sections.some((section) => section.type === type);
  const format = (start: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(data.metadata.locale, { ...options, timeZone: primary.timezone }).format(new Date(start));
  const paragraphs = (text: string) => text.split(/\n\s*\n/).map((line, index) => h("p", { key: index }, line));
  const timeline = (items: NonNullable<StoryContent["program"]>["events"]) => {
    const groups = new Map<string, typeof items>();
    for (const event of orderedStoryEvents(items)) {
      const day = format(event.start, { weekday: "long", month: "short", day: "numeric", year: "numeric" });
      groups.set(day, [...(groups.get(day) ?? []), event]);
    }
    return h("div", { className: "story-timeline" }, [...groups].map(([day, events]) => h("div", { key: day, className: "story-event-group" },
      h("p", { className: "story-event-day" }, day), h("ol", null, events.map((event, index) => h("li", { key: `${event.start}-${index}` },
        h("time", { dateTime: event.start }, format(event.start, { hour: "numeric", minute: "2-digit" })),
        h("div", null, h("h3", null, event.title), h("p", null, event.description), event.venue && event.venue !== data.venues.find((venue) => venue.id === primary.venueId)?.name && !event.description.includes(event.venue) && h("p", null, event.venue))))))));
  };
  const welcome = sections.find((section) => section.type === "welcome");
  const closing = sections.find((section) => section.type === "closing");
  const gallery = sections.find((section) => section.type === "gallery");
  const cover = data.media.find((image) => image.id === data.sharing.imageId);
  const photos = gallery?.type === "gallery" ? gallery.content.imageIds.map((id) => data.media.find((image) => image.id === id)!) : [];
  if (cover && !photos.some((image) => image.id === cover.id)) photos.unshift(cover);
  const firstChapter = welcome || story.letter ? "invitation" : story.dateReveal ? "date" : "program";
  return h(StoryExperience, { children: h("main", { lang: data.metadata.locale, className: "story-main" },
    h(CeremonialOpening, { target: firstChapter, children: h("div", { className: "story-opening-frame" },
      mark("hero-heart", "story-hero-heart"), h("p", { className: "story-opening-line" }, story.opening.line), rule(),
      h("h1", { id: "v3-opening-heading", tabIndex: -1, "aria-label": couple }, partners.map((person, index) => h("span", { key: person.id, className: "story-partner" },
        index > 0 && h("em", { className: "story-amp", "aria-hidden": true }, "&"),
        h("span", { className: "story-name" }, person.name),
        person.familyText && h("span", { className: "story-family" }, person.familyText)))),
      story.opening.familyLine && h("p", { className: "story-family" }, story.opening.familyLine)) }),
    h("div", { className: "story-paper" },
      (welcome || story.letter) && h("section", { id: "v3-invitation", "data-chapter": "invitation", className: "story-letter", tabIndex: -1 },
        h("div", null, rule(), story.letter?.heading && h("h2", { className: "story-sr-only" }, story.letter.heading),
          welcome?.type === "welcome" && paragraphs(welcome.content.message), story.letter?.secondaryParagraph && paragraphs(story.letter.secondaryParagraph), rule())),
      h("div", { className: "story-sections" },
        story.dateReveal && chapter("date", story.dateReveal.heading, h("div", null,
          h(DateReveal, { children: h("div", null, h("p", { className: "story-date-invited" }, "You're Invited!"),
            h("time", { className: "story-date-type", dateTime: primary.start }, format(primary.start, { month: "long", day: "numeric", year: "numeric" })),
            h("p", { className: "story-date-weekday" }, format(primary.start, { weekday: "long" })),
            h("p", { className: "story-date-time" }, format(primary.start, { hour: "numeric", minute: "2-digit" }))) }),
          h(SaveDate, { title: data.metadata.title, start: primary.start, end: primary.end, location: data.venues.find((venue) => venue.id === primary.venueId)?.address ?? "" }),
          story.dateReveal.supportingLine && h("p", { className: "story-sr-only" }, story.dateReveal.supportingLine))),
        photos.length > 0 && chapter("portrait", undefined, h(StoryPhotos, { images: photos })),
        enabled("countdown") && story.countdown && chapter("countdown", story.countdown.heading || undefined, h(Countdown, { target: story.countdown.target })),
        chapter("program", story.program?.heading ?? "Program Timeline", timeline(story.program?.events ?? data.events.map((event) => ({ title: event.title, start: event.start, description: event.description ?? "Join us to celebrate.", venue: data.venues.find((venue) => venue.id === event.venueId)?.name ?? "Venue to follow" })))),
        enabled("locations") && chapter("venue", story.venue?.heading ?? "Venue", data.venues.map((venue) => h("article", { key: venue.id, className: "story-venue-block" },
          h("h3", null, venue.name), h("p", null, venue.address), story.venue?.note && h("p", null, story.venue.note),
          venue.mapUrl && h("iframe", { className: "story-map", src: `https://maps.google.com/maps?${new URLSearchParams({ q: `${venue.name}, ${venue.address}`, t: "m", z: "14", output: "embed" })}`, loading: "lazy", title: `Map of ${venue.name}`, referrerPolicy: "no-referrer" }),
          venue.mapUrl && h("a", { className: "story-button", href: venue.mapUrl, target: "_blank", rel: "noopener noreferrer", "aria-label": `${story.venue?.mapLabel ?? "View on Google Maps"} for ${venue.name} (opens in a new tab)` }, story.venue?.mapLabel ?? "View on Google Maps")))),
        story.dressCode && chapter("dress", story.dressCode.heading, h("div", null,
          h("dl", { className: "story-dress-columns" }, h("div", null, h("dt", null, "Women"), h("dd", null, story.dressCode.women)), h("div", null, h("dt", null, "Men"), h("dd", null, story.dressCode.men))), story.dressCode.note && h("p", null, story.dressCode.note))),
        story.additionalEvents && chapter("additional", story.additionalEvents.heading, timeline(story.additionalEvents.events)),
        story.transportation && chapter("transport", story.transportation.heading, h("div", { className: "story-practical-copy" }, paragraphs(story.transportation.instructions))),
        story.accommodation && chapter("stay", story.accommodation.heading, h("div", { className: "story-practical-copy" }, paragraphs(story.accommodation.information), story.accommodation.checkInOut && h("p", null, story.accommodation.checkInOut))),
        chapter("gifts", "Gifts", h("div", { className: "story-practical-copy" }, h("p", null, "Your love, blessings, and presence are the greatest gifts we could ever ask for."))),
        story.rsvp && chapter("rsvp", story.rsvp.heading, h("form", { className: "story-rsvp-form", "aria-describedby": "v3-rsvp-status" },
          h("p", { id: "v3-rsvp-status", role: "status" }, "Online replies are not available yet. Please contact the hosts to confirm your attendance."),
          h("fieldset", { disabled: true }, h("legend", { className: "story-sr-only" }, story.rsvp.attendanceQuestion),
            h("label", null, story.rsvp.guestNameLabel, h("input", { name: "guestName", autoComplete: "name", placeholder: "Your full name" })),
            h("label", null, story.rsvp.attendanceQuestion, h("select", { name: "attendance", defaultValue: "" }, h("option", { value: "" }, "Select..."), h("option", { value: "yes" }, story.rsvp.acceptLabel ?? "Yes"), h("option", { value: "no" }, story.rsvp.declineLabel ?? "No"))),
            h("label", null, story.rsvp.messageLabel, h("textarea", { name: "message", rows: 3, placeholder: "Write your wishes..." })), h("button", { className: "story-button", type: "button" }, story.rsvp.submitLabel)))),
        closing?.type === "closing" && h("div", { className: "story-ending" }, chapter("closing", undefined,
          h("div", { className: "story-closing-copy" }, mark("closing-rule", "story-closing-rule"), h("h2", null, story.closing?.heading ?? closing.content.heading),
            paragraphs(closing.content.message), h("p", { className: "story-signature" }, couple), story.closing?.signature && h("p", null, story.closing.signature), mark("closing-rule", "story-closing-rule story-flipped")))))),
    h("footer", { className: "story-footer" }, couple),
    data.audio?.enabled && h(StoryAudio, { url: data.audio.url })) });
}
