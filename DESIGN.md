---
version: alpha
name: Kshanam
description: An editorial wedding invitation brand with a calm internal studio.
colors:
  ivory: "#f8f6f0"
  surface: "#ffffff"
  stone: "#f1f0eb"
  ink: "#292f2b"
  muted: "#64685f"
  gold: "#806742"
  line: "#dedfd7"
  sage: "#e7ece3"
  success: "#365d43"
  danger: "#a13f35"
  focus: "#6b613f"
typography:
  display:
    fontFamily: '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif'
  utility:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
rounded:
  DEFAULT: "8px"
  field: "6px"
  editorial: "3px"
spacing:
  page-max: "1200px"
  control-min: "44px"
  field-gap: "20px"
components:
  button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.DEFAULT}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
  badge:
    backgroundColor: "{colors.stone}"
    textColor: "{colors.muted}"
---

# Kshanam design system

## Overview

The public brand feels like an invitation suite on a boutique wedding studio's desk: warm paper, a considered serif headline, and botanical linework. The signature is the framed paper invitation study, an original CSS/SVG illustration of the existing Ivory design. References are editorial wedding studios and boutique hospitality; restraint wins everywhere else.

The internal studio feels like Apple Settings with the working density of Linear: a compact sidebar, soft boundaries, legible rows, and clear actions. Public `/` and `/templates` use the brand register. `/admin` uses the product register. Existing guest invitations retain their pinned renderer and style contracts.

Audience: Indian couples and their families browsing designs; internal operators working on invitations; guests on phones. The product UI is English, with en-IN dates and explicit Asia/Kolkata administrative timestamps. Invitation locale/timezone remain controlled by saved data. No Japan-specific requirements exist.

Runtime ownership: `components/product/product.css` is the canonical hand-authored token source. This file mirrors its `--ui-*` variables. `colors.*` maps to `--ui-*` with the same suffix; display/utility map to `--ui-serif`/`--ui-sans`; DEFAULT maps to `--ui-radius`. Shared class recipes consume those variables. Product CSS is imported only by marketing and private studio layouts, never by a guest invitation route. No new fonts, UI framework, or animation dependency is required.

## Colors

Ivory carries the public page; stone and white separate internal surfaces. Ink is the primary text/action color. Muted text remains readable on every light surface. Gold is a restrained editorial accent, not a low-contrast button fill. Sage/success distinguish published status; danger accompanies explicit error or removal text. Focus uses a contrasting outline. Decorative paper studies use material shades independently of semantic action tokens.

## Typography

Native Iowan/Palatino/Georgia display faces keep loading immediate. Public headlines use a strong serif, balanced line breaks, restrained italics, and generous line height. System sans-serif owns navigation, forms, and data. Public body text is 14–16px; compact admin labels are 12–13px, with inputs at 16px on phones to avoid automatic zoom. Font fallback follows the platform for user-entered scripts.

## Layout

Public content is bounded at 1200px with 48px desktop and 20px phone gutters. Editorial sections breathe without large empty hero regions. The collection is a responsive two-column composition with one honest available design and a quiet explanatory aside, becoming one column on phones.

Admin uses a 208px sidebar (180px on small desktop), then inline top navigation below 768px. Forms scroll with the document and use two columns where space permits. Invitation records remain independently understandable rows with all actions available on mobile. Existing pagination stays at 50 records. Editor navigation becomes wrapped links at compact widths. Actions are sticky only on desktop; mobile actions remain in normal document flow to avoid keyboard/viewport obstruction. The private preview iframe provides real CSS viewport isolation.

## Elevation & Depth

Borders and tonal layers express hierarchy. Only the paper study and desktop action rail use restrained shadows. No global glass, gradients, floating-card grid, or sticky mobile chrome.

## Shapes

Editorial images have straight edges; public CTAs use 3px corners. Admin panels and buttons use 8px corners, fields 6px. Status badges have small corners. The botanical emblem is decorative; no information depends on it.

## Components

`ui-button` owns hover, focus, active, disabled, and busy geometry; `button-primary`, `button-secondary`, `button-ghost`, and `button-danger` choose emphasis/intent. Native inputs/textarea/select share `ui-input`. Native checkbox toggles retain keyboard semantics. `ui-badge` always carries readable status text. `ui-notice` owns persistent success/error feedback, never a disappearing toast.

`AdminShell` owns private navigation. `PreviewShell` owns private viewport controls and its iframe. Public shell owns wordmark, collection navigation, skip link, and footer. No public shell includes admin navigation.

Motion is limited to 160ms control color feedback and a 1px pressed affordance, disabled for reduced motion. Global document scrollbars use the same token palette when product chrome is present, with forced-colors fallback. Icons are small original line SVGs or text arrows with visible labels.

## Do's and Don'ts

- Use whitespace, type, and hairlines to create hierarchy.
- Keep real save/conflict/publish state and security boundaries authoritative.
- Label examples and unavailable enquiries honestly; never invent testimonials, counts, or packages.
- Do not apply product styles to existing guest invitations or change a pinned template's semantics.
- Do not hide essential actions behind hover, add neon/glass, or make every block a rounded card.

### Ivory Botanical v3 refinement

The selectable catalog contains only v3. Existing v1/v2 published pins retain their original renderers. The v3 canvas uses clean architectural arches, fine gold rules, ivory paper, and sage panels without repeated leaf drawings. Its public demo fills the viewport without marketing navigation. Opening aligns the invitation to its start. The demo soundtrack is the exact MP3 supplied in the reference archive; customer-uploaded music and explicit disable choices remain authoritative.
