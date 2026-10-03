import { cloneElement, createElement as h, type ReactElement, type ReactNode } from "react";
import { IvoryBotanical } from "../v1/renderer.ts";
import type { TemplateRenderProps } from "../../contracts.ts";
import type { InvitationData } from "../../../lib/invitations/schema.ts";

function image(item: InvitationData["media"][number], hero = false) {
  return h("figure", { key: item.id, className: hero ? "ivory-cover" : "ivory-photo" },
    h("img", { src: item.url, width: item.width, height: item.height, alt: item.alt,
      loading: hero ? "eager" : "lazy", fetchPriority: hero ? "high" : "auto", decoding: "async" }),
    item.caption && h("figcaption", null, item.caption));
}

// Reuse the released text composition. V1 code and its published semantics stay pinned.
export function IvoryBotanicalMedia(props: TemplateRenderProps) {
  const base = IvoryBotanical({ ...props, sections: props.sections.filter((s) => s.type !== "gallery") }) as ReactElement<{ children?: ReactNode }>;
  const existing = base.props.children as ReactElement<{ children?: ReactNode }>[];
  const hero = props.data.media.find((m) => m.id === props.data.sharing.imageId);
  const children = props.sections.map((section) => {
    if (section.type === "gallery") {
      if (!section.content.imageIds.length) return null;
      return h("section", { key: section.id, id: `section-${section.id}`, className: "ivory-section ivory-gallery", "aria-labelledby": `section-${section.id}-heading` },
        h("h2", { id: `section-${section.id}-heading` }, section.content.heading),
        h("div", { className: "ivory-gallery-grid" }, section.content.imageIds.map((id) => image(props.data.media.find((m) => m.id === id)!))));
    }
    const element = existing.find((e) => e.key === section.id)!;
    return section.type === "hero" && hero ? cloneElement(element, {}, image(hero, true), element.props.children) : element;
  });
  const audio = props.data.audio;
  return cloneElement(base, {}, children, audio?.enabled && h("aside", { className: "ivory-audio", "aria-label": "Invitation audio" },
    h("p", null, audio.title), h("audio", { key: audio.url, src: audio.url, controls: true, preload: "none", "aria-label": audio.title })));
}
