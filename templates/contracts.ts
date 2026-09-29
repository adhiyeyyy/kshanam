import type { ComponentType } from "react";
import type { InvitationData, Section, SectionType, ThemeTokens } from "../lib/invitations/schema.ts";

export type TemplateRenderProps = {
  data: InvitationData;
  sections: readonly Section[];
  theme: Readonly<ThemeTokens>;
};
export type TemplateDefinition = {
  readonly id: string;
  readonly version: number;
  readonly name: string;
  readonly supportedSections: readonly SectionType[];
  readonly theme: Readonly<ThemeTokens>;
  readonly Renderer: ComponentType<TemplateRenderProps>;
};
