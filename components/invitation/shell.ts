import { createElement as h, type ReactNode } from "react";
import type { ThemeTokens } from "../../lib/invitations/schema.ts";

export function InvitationShell({ children, locale, theme }: { children: ReactNode; locale: string; theme: Readonly<ThemeTokens> }) {
  return h("main", {
    lang: locale, "data-motion": theme.motion,
    style: { width: "100%", maxWidth: "44rem", marginInline: "auto", overflowWrap: "anywhere",
      background: theme.background, color: theme.text, fontFamily: theme.bodyFont,
      display: "grid", gap: theme.sectionGap, padding: "1rem", boxSizing: "border-box" },
  }, children);
}

export function InvitationSection({ id, heading, hero = false, children }: { id: string; heading: string; hero?: boolean; children: ReactNode }) {
  const headingId = `section-${id}-heading`;
  return h("section", { id: `section-${id}`, "aria-labelledby": headingId },
    h(hero ? "h1" : "h2", { id: headingId }, heading), children);
}
