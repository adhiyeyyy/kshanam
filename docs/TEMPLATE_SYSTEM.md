# Template system contract

## Registries and rendering

`TemplateRegistry` maps immutable `(templateId, version)` to a renderer and manifest: schema version, supported section types, required sections, default order, reorder groups/locked positions, allowed variants, token set and media constraints. Database catalog/version records reference these code-owned entries; they never contain executable templates or customer data. Demo fixtures are separate fictional records.

The section registry maps stable types to validation, normalized-data selectors, semantic renderer contracts and editor fields. A section instance has a stable logical key, type, enabled flag, position and allowed variant. Theme JSON cannot inject CSS, HTML or scripts. Template-specific options are small enums/ranges declared in the manifest.

Renderer input is a validated, read-only projection of one invitation version. It selects the exact registered version, filters disabled sections, applies validated order and renders the section registry. It performs no persistence or customer lookup. Missing versions fail explicitly; never silently fall back to a newer design. Admin preview and publication use the same renderer, differing only in source and preview chrome.

## Common section inventory

| Type | Data source / behavior | V1 rules |
|---|---|---|
| Opening | Template presentation with couple/date projection | Optional; static Ivory opening; never hides access to core information. |
| Hero | Couple names, primary event, family text | Required; locked first after optional opening. |
| Welcome | Invitation message/text items | Optional. |
| Countdown | Primary event instant/timezone | Optional; four readable units; completed state shows wedding date rather than negative values. |
| Events | Ordered event links, venue and dress information | Required; at least primary event; date always visible. |
| Gallery | Ordered media, alt text/captions/focal points | Optional; disabled or omitted when empty; no broken placeholders. |
| Locations | Venues/map links from linked events | Optional; external map links first, no mandatory embedded map. |
| Travel / accommodation / gifts | Structured text/link items | Optional later V1; no payment collection. |
| RSVP | Versioned settings plus separate guest endpoint | Optional later V1; submissions never become template content. |
| Closing | Closing message | Optional; locked last. |
| Audio control | Validated audio attachment | Optional global control, outside reorderable flow; explicit play/pause, no audible autoplay. |

The first slice supports hero, welcome, countdown, events, locations and closing. Gallery/audio upload, RSVP and supplementary sections are added in later roadmap phases. Unsupported types cannot be enabled through the editor.

## Original template manifests

| ID | Direction | Opening / variants |
|---|---|---|
| `ivory-botanical` | Warm paper, sage accents, serif names, generous reading space | Static opening; text-first hero; photo variant only after gallery/media support. Baseline complete renderer. |
| `heritage-courtyard` | Original courtyard geometry, maroon and antique gold | Optional brief restrained reveal with visible skip; ornamental frame variant. No copied architectural artwork. |
| `midnight-editorial` | Navy/champagne, strong editorial names, sparse decoration | Static or short fade; portrait and text-first variants. |

Tokens cover palette, typography roles, spacing scale, content width, borders and permitted motion. Components share semantics, data selectors and accessible controls; composition, motifs and token values belong to the pinned template version. All three use the same business model.

## Validation and compatibility

Validate on draft save for field shape; incomplete drafts are allowed and expose errors. Preview reports missing requirements. Publish strictly validates required names/events, timezone, event references, allowed types/variants, unique keys/order, required section visibility, ready media and RSVP consistency. Never silently drop unsupported content.

Reorder only within declared groups. Required sections cannot be disabled. Disabling preserves draft data; public projections omit disabled content and its unused media. Changing templates is a draft-only operation showing incompatible sections/options before acceptance.

Each release is immutable. New design changes get a new template version; existing invitations stay pinned. Keep old renderer modules, fonts and assets available while referenced. Shared component changes require old-version visual/regression checks; freeze version-sensitive implementations where needed. Security/accessibility fixes are reviewed against all affected versions and recorded.

Upgrades are explicit: clone/migrate into a draft, validate, preview, then publish. No automatic live upgrade. Data-schema migrations use versioned adapters and must preserve historical rendering. Retiring a template prevents new selection but does not break existing invitations; deletion is forbidden while referenced.
