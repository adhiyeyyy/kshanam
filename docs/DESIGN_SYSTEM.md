# Original design system

Proposed values, to be verified in implementation. Emulate clear demos, structured sections and direct enquiry functionally; do not copy competitor assets, text, logos, compositions, template names or animations.

## Foundations

| Area | Rule |
|---|---|
| Typography | Admin/public utility body: system sans initially; invitation headings: licensed elegant serif, body: readable sans/serif. Final font selection and language coverage TBD. Maximum two families per template; self-host/subset where licensed. |
| Type roles | Body 16–18px, line-height 1.5–1.7; labels ≥14px; section headings 28–40px; couple names fluid 36–72px with wrapping. Do not shrink long names into unreadable text. |
| Spacing | 4px base; steps 4/8/12/16/24/32/48/64/96. Mobile gutters 20px, desktop 32px; section padding 48–64px mobile, 80–96px desktop. |
| Widths | Mobile first; breakpoints 640/768/1024/1280px. Invitation text ≤44rem; galleries ≤64rem; public/admin shell ≤75rem. Test 320, 390, 768 and 1280px plus text zoom. |
| Surfaces | Warm neutral base, restrained rounded controls (8–12px), 1px borders; subtle shadows only for elevated cards/overlays. Paper texture is original, low contrast and decorative; never compromises text. |
| Controls | Descriptive labels, persistent focus ring, distinct disabled/loading/error states; ≥44×44px targets with separation. Buttons communicate one action; no icon-only unlabeled controls. |

## Palette directions

| Surface | Background / text / accents |
|---|---|
| Public/admin foundation | `#FAF8F3` / `#242B26` / sage `#536B54`; white form surfaces and `#D6DAD2` decorative borders. |
| Ivory Botanical | `#F7F2E8` / `#28372B` / sage `#637C63`, pale botanical `#DCE4D5`. Original line drawings; subtle paper grain. |
| Heritage Courtyard | `#F4E8D5` / maroon `#591F2D` / antique gold `#A77B36`. Original geometric arches; flat framed panels and restrained ornament. |
| Midnight Editorial | navy `#111D30` / ivory `#F5EFE4` / champagne `#D2B98C`. Large editorial type, portrait space, thin rules; minimal texture. |

These are tokens, not verified contrast pairings. Check every text/control state against WCAG AA: 4.5:1 normal text, 3:1 large text and meaningful UI graphics. Pale/gold accents default to decoration unless tested. Status never relies on color alone.

## Motion, imagery and mobile

- Control feedback 120–180ms; optional entrance fades 240–400ms, ≤12px movement. Heritage reveal targets ≤1.2s with immediate skip; content must remain available when motion fails. No required cinematic loading gate.
- Reduced motion removes reveal, parallax, smooth scrolling and decorative animation; show final content immediately. No flashing, scroll hijacking or automatic audio. Preserve audio preference only after explicit user action.
- Responsive images have intrinsic dimensions, responsive sizes and intentional crops/focal points. Load the hero eagerly only when it is the actual key image; lazy-load below-fold media. Offer full gallery viewing with keyboard navigation and close controls. Empty media slots do not render.
- Single-column reading order on phones; name wrapping, four-unit countdown and event labels must fit 320px. Gallery may use two columns only when legible. Date and venue are visible without scratch/tap mechanics.
- Fixed audio/demo controls respect safe areas and reserve content space; never cover countdown, RSVP, map links or closing content. Marketing enquiry CTA belongs to demo chrome, not customer guest invitations.
- Keep public pages readable under slow network, missing media, muted audio and JavaScript failure. Skeletons reserve space; failures expose useful text/retry rather than endless loading.

## Accessibility and content gates

Semantic headings/landmarks, one page H1, keyboard-complete interaction, visible focus, accessible field errors and logical reading order. Decorative imagery has empty alt text; meaningful gallery images get editable descriptions. Dialogs trap/restore focus. Countdown updates must not announce every second. Test 200% text zoom, 400% page zoom/reflow and screen-reader reading order.

Support realistic long names, family lines, multiple events and explicit timezone formatting. Multilingual support must be confirmed before promising languages; choose fonts with required glyph coverage. No placeholder customer names/dates may reach publication. Draft preview chrome clearly states “Draft—changes are not live.”
