import { createElement as h, type ReactNode } from "react";
import { Countdown } from "../../../components/invitation/countdown.ts";
import { DateReveal, OpeningControl, StoryExperience } from "./experience.ts";
import type { TemplateRenderProps } from "../../contracts.ts";
import type { InvitationData } from "../../../lib/invitations/schema.ts";
import type { StoryContent } from "../../../lib/invitations/story.ts";

// Original sprig geometry, drawn for Kshanam. Never contains essential text.
function Sprig() {
  return h("svg", { viewBox: "0 0 200 280", className: "story-sprig", fill: "none", "aria-hidden": true },
    h("path", { d: "M41 270Q113 179 130 18M80 209Q42 158 32 104M108 142Q152 109 174 66", stroke: "currentColor", strokeWidth: 1 }),
    ...[[55,239,-35],[73,213,35],[87,184,-40],[102,152,45],[114,117,-35],[124,82,30],[130,40,-20],[48,148,-50],[153,98,45]].map(([x,y,r], i) =>
      h("ellipse", { key: i, cx: x, cy: y, rx: 11, ry: 27, transform: `rotate(${r} ${x} ${y})`, fill: "currentColor", fillOpacity: .12, stroke: "currentColor", strokeWidth: .6 })));
}

function chapter(id: string, heading: string | undefined, body: ReactNode, kind = id) {
  return h("section", { key: id, id: `v3-${id}`, tabIndex: -1, className: `story-chapter story-${kind}`, "data-chapter": kind,
    "aria-labelledby": heading ? `v3-${id}-heading` : undefined },
    heading && h("h2", { id: `v3-${id}-heading`, tabIndex: -1 }, heading), body);
}

function photo(item: InvitationData["media"][number], hero = false) {
  return h("figure", { key: item.id, className: hero ? "story-photo-frame" : "story-print" },
    h("img", { src: item.url, alt: item.alt, width: item.width, height: item.height, loading: "lazy", decoding: "async" }),
    item.caption && h("figcaption", null, item.caption));
}

export function orderedStoryEvents(events: NonNullable<StoryContent["program"]>["events"]) {
  return [...events].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

export function IvoryBotanicalStory({ data, sections }: TemplateRenderProps) {
  const story = data.story!;
  const primary = data.events.find((event) => event.id === data.metadata.primaryEventId)!;
  const hero = sections.find((section) => section.type === "hero")!;
  const partners = hero.type === "hero" ? hero.content.personIds.map((id) => data.people.find((p) => p.id === id)!) : data.people;
  const couple = partners.map((person) => person.name).join(" & ");
  const monogram = partners.map((person) => Array.from(person.name)[0]).join(" · ");
  const enabled = (type: string) => sections.some((section) => section.type === type);
  const date = (start: string, time = false) => h("time", { dateTime: start }, new Intl.DateTimeFormat(data.metadata.locale,
    { ...(time ? { dateStyle: "medium", timeStyle: "short" } as const : { dateStyle: "full" } as const), timeZone: primary.timezone }).format(new Date(start)));
  const paragraphs = (text: string) => text.split(/\n\s*\n/).map((line, i) => h("p", { key: i }, line));
  const timeline = (items: NonNullable<StoryContent["program"]>["events"]) => h("ol", { className: "story-timeline" },
    orderedStoryEvents(items).map((event, index) => h("li", { key: `${event.start}-${index}`, style: { "--node": index } as React.CSSProperties },
      date(event.start, true), h("h3", null, event.title), h("p", null, event.description),
      h("p", { className: "story-caption" }, event.venue ?? data.venues.find((v) => v.id === event.venueId)!.name))));
  const welcome = sections.find((s) => s.type === "welcome");
  const closing = sections.find((s) => s.type === "closing");
  const gallery = sections.find((s) => s.type === "gallery");
  const firstChapter = welcome || story.letter ? "invitation" : story.dateReveal ? "date" : "program";
  const cover = data.media.find((image) => image.id === data.sharing.imageId);
  return h(StoryExperience, { children: h("main", { lang: data.metadata.locale, className: "story-main" },
    h("section", { className: "story-opening", "aria-labelledby": "v3-opening-heading" },
      h("a", { className: "story-skip", href: `#v3-${firstChapter}` }, "Skip opening"),
      h("div", { className: "story-gate", "aria-hidden": true }, h(Sprig), h(Sprig)),
      h("div", { className: "story-opening-copy" }, h("p", { className: "story-eyebrow" }, story.opening.line),
        h("div", { className: "story-seal", "aria-hidden": true }, monogram),
        h("h1", { id: "v3-opening-heading" }, partners.map((p, i) => h("span", { key: p.id }, i > 0 && h("em", null, "&"), p.name))),
        (story.opening.familyLine || partners.some((p) => p.familyText)) && h("p", { className: "story-family" }, story.opening.familyLine ?? partners.map((p) => p.familyText).filter(Boolean).join(" · ")),
        h("p", { className: "story-caption" }, date(primary.start)), h(OpeningControl, { target: firstChapter }))),
    (welcome || story.letter) && chapter("invitation", story.letter?.heading ?? (welcome?.type === "welcome" ? welcome.content.heading : "An invitation for you"),
      h("div", { className: "story-letter" }, h("span", { className: "story-rule", "aria-hidden": true }),
        welcome?.type === "welcome" && paragraphs(welcome.content.message), story.letter?.secondaryParagraph && paragraphs(story.letter.secondaryParagraph)), "letter"),
    story.dateReveal && chapter("date", story.dateReveal.heading, h(DateReveal, { ornament: h(Sprig), children:
      h("div", null, h("p", { className: "story-date-type" }, date(primary.start)), story.dateReveal.supportingLine && h("p", null, story.dateReveal.supportingLine)) })),
    cover && chapter("portrait", undefined, photo(cover, true)),
    enabled("countdown") && story.countdown && chapter("countdown", story.countdown.heading || undefined,
      h("div", null, h(Countdown, { target: story.countdown.target }), h("p", { className: "story-caption" }, date(story.countdown.target, true)))),
    chapter("program", story.program?.heading ?? "The wedding day", timeline(story.program?.events ?? data.events.map((e) => ({ title: e.title, start: e.start, description: e.description ?? "Join us to celebrate.", venue: data.venues.find((v) => v.id === e.venueId)?.name ?? "Venue to follow" })))),
    enabled("locations") && chapter("venue", story.venue?.heading ?? "Where we gather", data.venues.map((venue) => h("article", { key: venue.id, className: "story-venue-block" },
      h(Sprig), h("h3", null, venue.name), h("p", null, venue.address), story.venue?.note && h("p", null, story.venue.note),
      venue.mapUrl && h("a", { className: "story-button", href: venue.mapUrl, target: "_blank", rel: "noopener noreferrer", "aria-label": `${story.venue?.mapLabel ?? "View map"} for ${venue.name} (opens in a new tab)` }, story.venue?.mapLabel ?? "View map", " ↗")))),
    story.dressCode && chapter("dress", story.dressCode.heading, h("div", null,
      h("dl", { className: "story-dress-columns" }, h("div", null, h("dt", null, "Women"), h("dd", null, story.dressCode.women)), h("div", null, h("dt", null, "Men"), h("dd", null, story.dressCode.men))),
      story.dressCode.note && h("p", { className: "story-caption" }, story.dressCode.note))),
    story.additionalEvents && chapter("additional", story.additionalEvents.heading, timeline(story.additionalEvents.events)),
    story.transportation && chapter("transport", story.transportation.heading, paragraphs(story.transportation.instructions), "logistics"),
    story.accommodation && chapter("stay", story.accommodation.heading, h("div", null, paragraphs(story.accommodation.information), story.accommodation.checkInOut && h("p", { className: "story-caption" }, story.accommodation.checkInOut)), "logistics"),
    gallery?.type === "gallery" && gallery.content.imageIds.length > 0 && chapter("gallery", story.gallery ? story.gallery.heading || undefined : gallery.content.heading,
      h("div", { className: "story-gallery-grid" }, gallery.content.imageIds.map((id) => photo(data.media.find((image) => image.id === id)!)))),
    story.rsvp && chapter("rsvp", story.rsvp.heading, h("form", { className: "story-rsvp", "aria-describedby": "v3-rsvp-status" },
      h("p", { id: "v3-rsvp-status", role: "status" }, "Online replies are not available yet. Please contact the hosts to confirm your attendance."),
      h("fieldset", { disabled: true }, h("legend", null, story.rsvp.attendanceQuestion),
        h("select", { name: "attendance", "aria-label": story.rsvp.attendanceQuestion }, h("option", { value: "yes" }, story.rsvp.acceptLabel ?? "Yes"), h("option", { value: "no" }, story.rsvp.declineLabel ?? "No")),
        h("label", null, story.rsvp.guestNameLabel, h("input", { name: "guestName", autoComplete: "name" })),
        h("label", null, story.rsvp.messageLabel, h("textarea", { name: "message", rows: 3 })),
        h("button", { className: "story-button", type: "button" }, story.rsvp.submitLabel)))),
    closing?.type === "closing" && chapter("closing", story.closing?.heading ?? closing.content.heading,
      h("div", null, h(Sprig), paragraphs(closing.content.message), h("p", { className: "story-signature" }, couple),
        story.closing?.signature && h("p", null, story.closing.signature), h("div", { className: "story-monogram", "aria-hidden": true }, monogram))),
    data.audio?.enabled && h("aside", { className: "story-audio", "aria-label": "Invitation audio" },
      h("span", null, data.audio.title), h("audio", { src: data.audio.url, controls: true, preload: "none", "aria-label": data.audio.title }))) });
}
