import { sectionSchemas, type SectionType } from "../lib/invitations/schema.ts";

// Content schemas are shared across designs; templates choose supported types.
export const SectionRegistry = Object.freeze({
  hero: { schema: sectionSchemas.hero, defaultOrder: 0, mayDisable: false, position: "first" },
  welcome: { schema: sectionSchemas.welcome, defaultOrder: 10, mayDisable: true, position: "free" },
  countdown: { schema: sectionSchemas.countdown, defaultOrder: 20, mayDisable: true, position: "free" },
  events: { schema: sectionSchemas.events, defaultOrder: 30, mayDisable: false, position: "free" },
  locations: { schema: sectionSchemas.locations, defaultOrder: 40, mayDisable: true, position: "free" },
  gallery: { schema: sectionSchemas.gallery, defaultOrder: 50, mayDisable: true, position: "free" },
  closing: { schema: sectionSchemas.closing, defaultOrder: 50, mayDisable: true, position: "last" },
} satisfies Record<SectionType, { schema: unknown; defaultOrder: number; mayDisable: boolean; position: string }>);
