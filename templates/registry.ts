import { IvoryBotanicalStory } from "./ivory-botanical/v3/renderer.ts";
import { IvoryBotanicalMedia } from "./ivory-botanical/v2/renderer.ts";
import { IvoryBotanical } from "./ivory-botanical/v1/renderer.ts";
import { themeSchema } from "../lib/invitations/schema.ts";
import type { TemplateDefinition } from "./contracts.ts";

// Code-owned Ivory v1 pin; released by the Phase 6D migration. Retain this renderer for published history.
const ivoryV1: TemplateDefinition = Object.freeze({
  id: "ivory-botanical", version: 1, name: "Ivory Botanical",
  supportedSections: Object.freeze(["hero", "welcome", "countdown", "events", "locations", "closing"] as const),
  theme: Object.freeze(themeSchema.parse({
    background: "#F7F2E8", surface: "#EEF0E6", text: "#28372B", secondaryText: "#53634F", accent: "#637C63",
    headingFont: "serif", bodyFont: "sans-serif", radius: 0, sectionGap: 64, motion: "none",
  })),
  Renderer: IvoryBotanical,
});

export const TemplateRegistry: readonly TemplateDefinition[] = Object.freeze([ivoryV1, Object.freeze({ ...ivoryV1, version: 2, supportedSections: Object.freeze([...ivoryV1.supportedSections, "gallery"] as const), Renderer: IvoryBotanicalMedia }), Object.freeze({ ...ivoryV1, version: 3, supportedSections: Object.freeze([...ivoryV1.supportedSections, "gallery"] as const), Renderer: IvoryBotanicalStory })]);

export function resolveTemplate(id: string, version: number): TemplateDefinition | undefined {
  return TemplateRegistry.find((template) => template.id === id && template.version === version);
}
