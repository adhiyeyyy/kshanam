import { createElement as h } from "react";
import { invitationSchema, templatePinSchema } from "./schema.ts";
import { SectionRegistry } from "../../sections/registry.ts";
import { resolveTemplate } from "../../templates/registry.ts";

export class InvitationConfigurationError extends Error {
  readonly code: "invalid-data" | "unknown-template" | "invalid-sections";
  constructor(code: "invalid-data" | "unknown-template" | "invalid-sections") {
    super("Invitation configuration is unavailable.");
    this.code = code;
  }
}

export function prepareInvitation(input: unknown, pinnedTemplate: unknown) {
  const pin = templatePinSchema.safeParse(pinnedTemplate);
  if (!pin.success) throw new InvitationConfigurationError("unknown-template");
  const template = resolveTemplate(pin.data.id, pin.data.version);
  if (!template) throw new InvitationConfigurationError("unknown-template");
  const parsed = invitationSchema.safeParse(input);
  if (!parsed.success) throw new InvitationConfigurationError("invalid-data");
  const data = parsed.data;
  if ((template.version === 3) !== Boolean(data.story)) throw new InvitationConfigurationError("invalid-data");
  const enabled = data.sections.filter((section) => section.enabled).sort((a, b) => a.order - b.order);
  for (const section of data.sections) {
    if (!template.supportedSections.includes(section.type) || (!section.enabled && !SectionRegistry[section.type].mayDisable)) {
      throw new InvitationConfigurationError("invalid-sections");
    }
  }
  // V1 contracts allow one instance per type; IDs remain stable across revisions.
  if (new Set(data.sections.map((s) => s.type)).size !== data.sections.length) throw new InvitationConfigurationError("invalid-sections");
  for (const type of template.supportedSections) {
    if (!SectionRegistry[type].mayDisable && !enabled.some((section) => section.type === type)) throw new InvitationConfigurationError("invalid-sections");
  }
  enabled.forEach((section, index) => {
    const position = SectionRegistry[section.type].position;
    if ((position === "first" && index !== 0) || (position === "last" && index !== enabled.length - 1)) throw new InvitationConfigurationError("invalid-sections");
  });
  return { template, data, sections: enabled, theme: template.theme };
}

export function InvitationRenderer({ data, template }: { data: unknown; template: unknown }) {
  try {
    const prepared = prepareInvitation(data, template);
    return h(prepared.template.Renderer, prepared);
  } catch (error) {
    if (!(error instanceof InvitationConfigurationError)) throw error;
    return h("main", null, h("h1", null, "Invitation unavailable"), h("p", null, "Please contact the person who shared this invitation."));
  }
}
