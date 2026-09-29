import { SemanticInvitation } from "../components/invitation/semantic-renderer.ts";
import { themeSchema } from "../lib/invitations/schema.ts";
import type { TemplateDefinition } from "./contracts.ts";

// Foundation-only definition, not a released production template or database seed.
const ivoryV1: TemplateDefinition = Object.freeze({
  id: "ivory-botanical", version: 1, name: "Ivory Botanical",
  supportedSections: Object.freeze(["hero", "welcome", "countdown", "events", "locations", "closing"] as const),
  theme: Object.freeze(themeSchema.parse({
    background: "#ffffff", surface: "#ffffff", text: "#202020", secondaryText: "#454545", accent: "#303030",
    headingFont: "serif", bodyFont: "sans-serif", radius: 0, sectionGap: 24, motion: "none",
  })),
  Renderer: SemanticInvitation,
});

export const TemplateRegistry: readonly TemplateDefinition[] = Object.freeze([ivoryV1]);

export function resolveTemplate(id: string, version: number): TemplateDefinition | undefined {
  return TemplateRegistry.find((template) => template.id === id && template.version === version);
}
