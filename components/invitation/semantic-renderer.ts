import { createElement as h, type ReactNode } from "react";
import type { TemplateRenderProps } from "../../templates/contracts.ts";
import type { InvitationData, Section } from "../../lib/invitations/schema.ts";
import { InvitationShell, InvitationSection } from "./shell.ts";

function eventDetails(data: InvitationData, id: string): ReactNode {
  const event = data.events.find((item) => item.id === id)!; // References validated before render.
  const venue = data.venues.find((item) => item.id === event.venueId);
  const formatted = new Intl.DateTimeFormat(data.metadata.locale, {
    dateStyle: "full", timeStyle: "short", timeZone: event.timezone,
  }).format(new Date(event.start));
  return h("div", { key: id }, h("p", null, event.title),
    h("time", { dateTime: event.start }, `${formatted} (${event.timezone})`),
    venue && h("p", null, `${venue.name} — ${venue.address}`));
}

function sectionBody(data: InvitationData, section: Section): ReactNode {
  switch (section.type) {
    case "gallery": return null;
    case "hero": return h("div", null,
      h("p", null, section.content.personIds.map((id) => data.people.find((person) => person.id === id)!.name).join(" & ")),
      eventDetails(data, section.content.eventId));
    case "welcome": case "closing": return h("p", null, section.content.message);
    // Foundation renders the target date only; no clock, hydration or animation.
    case "countdown": return eventDetails(data, section.content.eventId);
    case "events": return section.content.eventIds.map((id) => eventDetails(data, id));
    case "locations": return section.content.venueIds.map((id) => {
      const venue = data.venues.find((item) => item.id === id)!;
      return h("div", { key: id }, h("p", null, venue.name), h("p", null, venue.address));
    });
  }
}

export function SemanticInvitation({ data, sections, theme }: TemplateRenderProps) {
  return h(InvitationShell, { locale: data.metadata.locale, theme, children: sections.map((section) =>
    h(InvitationSection, { key: section.id, id: section.id, hero: section.type === "hero",
      heading: section.type === "hero" ? data.metadata.title : section.content.heading,
      children: sectionBody(data, section),
    })),
  });
}
