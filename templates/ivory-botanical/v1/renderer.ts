import { createElement as h, type CSSProperties, type ReactNode } from "react";
import { Countdown } from "../../../components/invitation/countdown.ts";
import type { InvitationData, Section } from "../../../lib/invitations/schema.ts";
import type { TemplateRenderProps } from "../../contracts.ts";

// Original botanical linework; decoration never carries invitation information.
function Botanical({ className = "" }: { className?: string }) {
  return h("svg", { className: `ivory-botanical ${className}`, viewBox: "0 0 160 260", fill: "none", "aria-hidden": true, focusable: false },
    h("path", { d: "M34 251C53 195 101 115 113 17M65 184C46 151 39 117 30 84M85 138C115 120 133 93 143 61M100 91C81 63 77 42 77 20", stroke: "currentColor", strokeWidth: 1.2 }),
    ...["M44 224C9 217 10 183 18 177C41 184 50 200 44 224Z", "M59 195C84 201 111 181 108 165C82 163 65 173 59 195Z", "M71 169C44 162 40 138 46 127C66 135 77 149 71 169Z", "M86 137C111 143 133 122 131 109C110 106 92 118 86 137Z", "M99 100C75 92 67 70 73 57C95 65 103 79 99 100Z", "M108 67C131 63 141 44 136 30C118 33 108 49 108 67Z", "M113 31C100 20 103 5 115 1C124 12 123 21 113 31Z", "M37 117C17 113 8 91 14 80C31 87 39 101 37 117Z", "M32 92C43 82 47 64 40 54C27 60 24 75 32 92Z", "M129 89C150 91 159 75 156 65C141 65 133 75 129 89Z", "M79 41C59 41 52 27 56 16C72 19 80 28 79 41Z"].map((d) => h("path", { key: d, d, fill: "currentColor", fillOpacity: .07, stroke: "currentColor", strokeWidth: .9 })));
}

function eventDate(data: InvitationData, id: string, time = false) {
  const event = data.events.find((item) => item.id === id)!;
  return h("time", { dateTime: event.start }, new Intl.DateTimeFormat(data.metadata.locale, {
    ...(time ? { timeStyle: "short" as const } : { dateStyle: "full" as const }), timeZone: event.timezone,
  }).format(new Date(event.start)));
}

function names(data: InvitationData, ids: readonly string[], className: string) {
  return h("span", { className }, ids.map((id, index) => h("span", { key: id },
    index > 0 && h("span", { className: "ivory-ampersand" }, " & "),
    h("span", { className: "ivory-person" }, data.people.find((person) => person.id === id)!.name))));
}

function content(data: InvitationData, section: Section, sections: readonly Section[]): ReactNode {
  const heading = section.type === "hero" ? null : h("h2", { id: `section-${section.id}-heading` }, section.content.heading);
  switch (section.type) {
    case "hero": {
      const event = data.events.find((item) => item.id === section.content.eventId)!;
      const venue = data.venues.find((item) => item.id === event.venueId);
      return h("div", { className: "ivory-hero-frame" },
        h(Botanical, { className: "ivory-branch-left" }), h(Botanical, { className: "ivory-branch-right" }),
        h("p", { className: "ivory-eyebrow" }, "Together with our families"),
        h("h1", { id: `section-${section.id}-heading` }, names(data, section.content.personIds, "ivory-names")),
        h("p", { className: "ivory-hero-context" }, "Invite you to celebrate our wedding"),
        h("div", { className: "ivory-rule", "aria-hidden": true }),
        h("p", { className: "ivory-hero-date" }, eventDate(data, event.id)),
        venue && h("p", { className: "ivory-hero-venue" }, venue.name),
        sections[1] && h("a", { className: "ivory-scroll", href: `#section-${sections[1].id}` }, "The celebration", h("span", { "aria-hidden": true }, "↓")));
    }
    case "welcome": return h("div", { className: "ivory-prose" },
      h("div", { className: "ivory-rule", "aria-hidden": true }), heading, h("p", null, section.content.message));
    case "countdown": return h("div", { className: "ivory-countdown-panel" },
      h("p", { className: "ivory-eyebrow" }, "A date close to our hearts"), heading,
      h(Countdown, { target: data.events.find((event) => event.id === section.content.eventId)!.start }),
      h("p", { className: "ivory-date" }, eventDate(data, section.content.eventId)));
    case "events": return h("div", null,
      h("p", { className: "ivory-eyebrow" }, "Come share our joy"), heading,
      h("div", { className: "ivory-events" }, section.content.eventIds.map((id) => {
        const event = data.events.find((item) => item.id === id)!;
        const venue = data.venues.find((item) => item.id === event.venueId);
        return h("article", { key: id, className: "ivory-event" },
          h("p", { className: "ivory-date" }, eventDate(data, id)), h("h3", null, event.title),
          h("p", { className: "ivory-event-time" }, eventDate(data, id, true), h("span", null, ` · ${event.timezone.replaceAll("_", " ")}`)),
          venue && h("p", { className: "ivory-event-venue" }, venue.name),
          event.description && h("p", { className: "ivory-event-description" }, event.description));
      })));
    case "locations": return h("div", null, h("p", { className: "ivory-eyebrow" }, "Where we gather"), heading,
      section.content.venueIds.map((id) => {
        const venue = data.venues.find((item) => item.id === id)!;
        return h("article", { className: "ivory-location", key: id }, h(Botanical, {}),
          h("div", null, h("h3", null, venue.name), h("p", null, venue.address),
            venue.mapUrl && h("a", { className: "ivory-map", href: venue.mapUrl, target: "_blank", rel: "noopener noreferrer", "aria-label": `View map for ${venue.name} (opens in a new tab)` },
              "View map", h("span", { "aria-hidden": true }, "↗"))));
      }));
    case "closing": {
      const hero = sections.find((item) => item.type === "hero");
      return h("div", { className: "ivory-prose" }, h(Botanical, {}), heading, h("p", null, section.content.message),
        hero?.type === "hero" && names(data, hero.content.personIds, "ivory-signature"));
    }
  }
}

export function IvoryBotanical({ data, sections, theme }: TemplateRenderProps) {
  return h("main", { className: "ivory", lang: data.metadata.locale, "data-motion": theme.motion,
    style: { "--ivory-paper": theme.background, "--ivory-surface": theme.surface, "--ivory-ink": theme.text,
      "--ivory-muted": theme.secondaryText, "--ivory-sage": theme.accent, "--ivory-gap": `${theme.sectionGap}px` } as CSSProperties },
    sections.map((section) => h("section", { key: section.id, id: `section-${section.id}`,
      className: `ivory-section ivory-${section.type}`, "aria-labelledby": `section-${section.id}-heading` },
    content(data, section, sections))));
}
