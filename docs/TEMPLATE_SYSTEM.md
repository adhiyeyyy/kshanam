# Template system contract

## Implemented Phase 5A foundation

- `lib/invitations/schema.ts` defines strict Zod schemas and inferred types for the **public render projection**, not SQL rows: metadata, people, dated events/timezones, venues, public image references, discriminated sections and sharing copy. Unknown fields, duplicate IDs/orders, invalid references and malformed timestamps are rejected. Media URLs must be unsigned public HTTPS URLs without credentials/query/fragment; meaningful images require alt text and decorative images require empty alt text. The later loader remains responsible for projecting only intentionally public data.
- `sections/registry.ts` registers **hero, welcome, countdown, events, locations, closing** with their content schemas, suggested order, visibility rules and fixed endpoint rules. Hero/events are required; hero is first and closing, when enabled, is last. Middle sections may reorder. One instance per type is supported initially. No gallery, RSVP, opening, music or other section is registered yet.
- `templates/registry.ts` exposes a frozen `TemplateRegistry` and exact `resolveTemplate(id, version)` lookup. The only entry is **ivory-botanical, integer version 1**, a neutral semantic foundation definition—not a released catalog template or database seed. It references the shared `SemanticInvitation` component, six supported types and a validated default theme. No implicit latest/fallback resolution exists.
- `prepareInvitation(unknownData, unknownPin)` validates and clones the public projection, checks the exact template's support/required sections and orders enabled instances without mutating input. Invalid configurations—including unsupported disabled types—throw `InvitationConfigurationError`. Duplicate display order is rejected rather than arbitrarily resolved. `InvitationRenderer` catches configuration errors and renders a generic unavailable state without exposing input or internal errors; programming errors propagate.
- `TemplateRenderProps` contains validated data, ordered enabled sections and semantic theme tokens. No database/Auth imports or fetches exist in this rendering path. `components/invitation` provides one main landmark, labelled sections, one H1, H2 section headings, wrapping layout and visible event times/venue text. Countdown uses the live clock implemented in Phase 5B and clamps elapsed events to zero. Media/sharing contracts are defined but no gallery or social-image generator is implemented.
- Theme tokens cover background/surface/text/secondary/accent, font roles, bounded radius/gap and `motion: 'none'`. The shell consumes baseline layout/color tokens; decorative styling is deferred. All output is static and already compatible with reduced motion; no motion hook or preference listener is needed yet.
- `fixtures/invitation.ts` is fictional development/test data only. `/dev/invitation` loads it only under `NODE_ENV=development`; all other modes return 404. The preview is labelled and noindex. `/invite/[slug]` remains unchanged. Seven behavioral tests run with `npm run test:templates`; no HTML snapshots or production fake records.

The remaining sections describe the target system; capabilities not listed above remain future work. Before releasing a real template version, complete Phase 5B and its visual/accessibility checks.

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

## Phase 6D publication pin

The existing Ivory Botanical v1 definition is released for the first real publishing flow. The forward migration registers/releases only that existing code-owned metadata with a SHA-256 checksum; released metadata cannot be edited. A publish validates authoring data, the shared allowlisted mapper and `prepareInvitation` before submitting the exact saved source to the locked transaction. The transaction verifies the pinned database release, renderer key and schema version; it does not choose the latest version or upgrade a draft.

Public `/invite/[slug]` uses only the live published source, the same mapper/Zod engine and exact TemplateRegistry entry as private preview. Draft edits affect only the copied next draft. Republish preserves every historical revision and template pin. Unsupported data/pins fail with a safe 404, without draft fallback. Public title/description come only from validated sharing fields; no custom OG image ships.

## Phase 6E media compatibility

Released `ivory-botanical@1` renderer and styles remain unchanged. Media saves explicitly upgrade the current draft to `ivory-botanical@2`; live invitations keep their existing pin until republished. V2 reuses v1 text composition and adds an optional cover, a stable `gallery` section (`id: gallery`), and optional native audio controls. Exact resolution remains mandatory; no implicit latest fallback exists. Shared Zod/registry additions preserve the v1 accepted rendering behavior.

The gallery has deterministic placement order, meaningful alt text (1–300 trimmed characters), optional captions (up to 300 characters), and responsive one/two-column CSS. Empty galleries render no placeholders. Below-the-fold images are lazy, with intrinsic width/height; the cover loads eagerly with high fetch priority. Uploaded images are static JPEG/PNG/WebP, at most 10 MiB and 40 megapixels. Sharp decodes the content, checks extension/MIME, rotates orientation, preserves aspect ratio, caps both dimensions at 1600px without enlargement, strips metadata, and encodes WebP at quality 82. Animated or unsupported images and malformed inputs are rejected. No cropper, image editor, gallery library or AVIF requirement was added.

Audio accepts MP3 only (`audio/mpeg`, `.mp3`), at most 12 MiB and 10 minutes. Every MPEG Layer III frame boundary is validated; malformed/truncated/free-bitrate inputs are rejected and ID3 tags are stripped. Audio is not transcoded or provided from a music catalog. The admin is responsible for rights/licensing. One draft track has an optional label and explicit enabled state. Guest output uses native `<audio controls preload="none">`, providing browser Play/Pause, volume/mute and seek controls. No autoplay, looping, opening gate or forced restart exists. Disabling audio omits the element, stopping playback when the updated preview/live document renders.

Public media props contain only opaque delivery URLs, display metadata and necessary dimensions. Operational source keys, bucket paths, checksums and admin identifiers are rejected or omitted. SQL public projection and the application mapper remain separate privacy boundaries.
