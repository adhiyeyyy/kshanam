# Ivory Botanical cinematic phase

Exact pin: `ivory-botanical@3`. V1 and V2 renderer/CSS files are unchanged. New invitations default to V3; existing drafts retain their pin. Media saves retain V3 instead of downgrading it to V2.

## Content and presentation

The public Zod model adds optional `story` content. V3 requires a nonempty opening line. V1/V2 reject story content. All objects are strict and reject presentation settings and private fields. Story payloads are bounded to 80 KB.

Supported content:

- Opening line, couple names, optional family line.
- Formal invitation heading, paragraph, optional secondary paragraph.
- Date-reveal heading, wedding date, optional supporting line.
- Optional countdown heading and absolute target date/time.
- Wedding program heading and chronologically sorted events: title, date/time, description, invitation-venue reference or venue text.
- Venue heading, name, full address, optional note, HTTPS map URL and map label.
- Dress-code heading, women’s guidance, men’s guidance, optional style/colour note.
- Additional event heading and ordered events: title, date/time, description and venue text/reference.
- Transportation heading and instructions.
- Accommodation heading, stay information, optional check-in/out note.
- Gallery heading (optional), ordered image references and optional captions.
- RSVP heading, attendance question, guest-name/message/submit labels, optional accept/decline labels.
- Closing heading, final message and optional signature/family line.
- Existing uploaded image/audio references, alt text and captions.

Optional story groups can be omitted. Existing section enable/disable controls gate the letter, countdown, venue, gallery and closing. V3 owns the chapter sequence; section positions are read-only in its editor. Hero and the wedding program remain required. Gallery without images is omitted. Admin edits text/data and uses the existing media system; there are no animation controls.

Template presentation uses original botanical SVG geometry, warm ivory `#f7f3e9`, sage `#78907a`, antique gold `#a48952`, and dark green `#213d32`. Native Palatino/Georgia display and serif body text pair with system utility text. No font download or new package is required.

Opening ornaments resolve within four seconds. Names remain readable throughout. Open invitation triggers a 450 ms paper dissolve, then focuses the next chapter; Skip opening is an immediate native anchor. Neither action locks scrolling or starts audio. There is no required replay or long wait.

Date reveal unfolds a botanical cover after a horizontal pointer drag of more than 35 px or a normal keyboard/tap button. The date remains available to assistive technology and also appears in the opening/program. Reduced motion and no-JavaScript fallback remove the cover immediately.

One IntersectionObserver triggers distinct chapter choreography: letter ink and drawing rule, portrait aperture, settling countdown numbers, growing timeline line and staggered nodes, composed venue appearance, printed gallery photographs, and a quiet botanical closing. Core copy is server-rendered and readable without observer support; no section waits indefinitely for animation. Reduced motion disables CSS choreography and bypasses the opening dissolve. No scroll-jacking, canvas, WebGL, animation framework or video background is used.

Gallery images use the existing optimized WebP derivatives, explicit dimensions, asynchronous decoding and lazy loading. Native sticky audio controls use `preload="none"`, never autoplay, and retain playback position during scrolling. Uploaded-audio licensing responsibility is unchanged.

RSVP is a disabled visual contract with a visible explanation directing guests to contact their hosts. It cannot submit or claim success. No RSVP persistence subsystem was added.

## Persistence and DEV data

Migration `20261005141419_cinematic_ivory_v3.sql` adds version-owned JSON content and extends the existing save/projection/publish/media functions. Existing published-row guards protect story content. Publication copies it to the next independent draft under the same transaction; existing media promotion, checksums, idempotency, stable slug, service-only grants and RLS remain in place.

Applied only to `kshanam-dev` (`fslkrjddxljrzhlaskoj`) as remote version `20261005141910`, name `cinematic_ivory_v3`. Recorded SQL is identical to the repository file: 25,812 bytes; MD5 `d5ad0d39c5753c0f702af3338fa0f3ee`. No migration-history repair or production deployment occurred.

Fictional DEV invitation: `9e745315-2292-4b59-ae1a-d5cd5b9fd518`.
Published revision: `401d61c5-5f8d-40cf-bc5c-4144643c8972`.
Slug: `dev-test-ivory-v3-20261005`.

- Private preview: http://127.0.0.1:3102/admin/invitations/9e745315-2292-4b59-ae1a-d5cd5b9fd518/preview
- Published DEV URL: http://127.0.0.1:3101/invite/dev-test-ivory-v3-20261005

Both are local production-mode app servers connected to the DEV database, not deployed production URLs. The existing `/dev/invitation` V1 fixture remains unchanged and returns 404 in production mode.

DEV stock photographs are independently licensed examples, not reference-recording assets or customer photographs:

- [Anna Frolova, garden embrace](https://www.pexels.com/photo/the-bride-and-groom-embracing-in-the-garden-26741258/).
- [Garden arch photograph](https://www.pexels.com/photo/happy-newlyweds-in-garden-at-wedding-day-4989912/).
- [Couple walking photograph](https://www.pexels.com/photo/back-view-of-bride-and-groom-holding-hands-and-walking-in-the-garden-15964939/).

The existing synthetic DEV audio sample was copied through the same validated upload/promotion path. No reference music was copied.

## Verification

Chromium 154, local production build, 390 × 844 / 768 × 844 / 1440 × 844:

- Entire opening-to-closing journey; letter/date/photo/countdown/program/venue/dress/additional events/travel/stay/gallery/RSVP/closing.
- Open and Skip controls, keyboard/button, mouse drag and emulated touch drag reveal, map popup and URL, ticking countdown and date math.
- Three loaded images; no broken resources, overflow, stuck content or console errors.
- Audio starts paused; play, pause and advancing playback across scrolling work.
- Reduced-motion content is immediately readable. No-JavaScript anchor and date fallback work.
- Private preview checked at all three widths. Editor save/reload works; editing a draft leaves published content unchanged.
- Public admin/list/new/editor/preview routes return 404. Old V1/V2 published invitations render with their original renderer.

The fixture contains 243 DOM elements and three image derivatives totalling 563,804 bytes (104,722 / 314,508 / 144,574 bytes). Maximum dimension is 1600 px. No animation dependency was added. This is a local browser verification, not a physical-phone FPS or field-performance guarantee.

All 31 app tests pass, including four focused V3 tests. All five SQL test suites pass: foundation, authoring, publishing, media, cinematic. Lint, typecheck, production build and whitespace check pass. New DB tests cover story save/projection, V3 retention during media saves, publish/next-draft copying, immutable story content, and private grants.

Secret scan: 18 browser artifacts and six HTML responses; zero server-secret matches. Anonymous customer/version reads and draft RPC calls are denied. All 21 public tables retain RLS. Remote rollback verification rejects modifying the V3 published story. Published source digests remain unchanged after draft edits:

- V1 `dev-test-phase6d-publishing-20261002`: `8cca31ad320579306ccc51127f8de347`.
- V2 `dev-test-phase6e-media-20261003`: `3a9709d0d36865bb57508d4c27a351bb`.
- V3 `dev-test-ivory-v3-20261005`: `4e1df8e58aa028a2b3ab327036019522`.

## Remaining limitations

RSVP submission is deferred. Event/countdown editors accept explicit ISO date/time values with timezone offsets. No physical iOS/Android device or Safari verification was performed. Local URLs require the app servers to remain running. The new migration must be applied before any later application rollout.

Pre-existing development dependency audit: five high-severity findings in the ESLint configuration dependency chain (`eslint-config-next`, `@next/eslint-plugin-next`, `fast-glob`, `micromatch`, `braces`). No runtime dependency was added or changed. Resolve that tooling audit in a separate maintenance phase.

Supabase advisors retain the existing intentional 21 closed-policy RLS notices and the [disabled leaked-password-protection warning](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). External admin access protection and unused Auth/provider hardening remain production launch requirements.

Recommended next phase: focused guest usability/accessibility testing on physical iOS/Android browsers, followed by a separately scoped RSVP persistence contract and implementation.

## Files changed

- `app/admin/(protected)/invitations/[id]/page.tsx`
- `app/admin/(protected)/invitations/actions.ts`
- `app/admin/(protected)/invitations/draft-form.tsx`
- `app/admin/(protected)/invitations/new/page.tsx`
- `app/admin/(protected)/invitations/story-editor.tsx`
- `app/admin/(protected)/templates/page.tsx`
- `app/globals.css`
- `app/icon.svg`
- `components/product/ui.test.ts`
- `docs/IVORY_V3.md`
- `fixtures/cinematic.ts`
- `lib/invitations/authoring.ts`
- `lib/invitations/mapping.ts`
- `lib/invitations/renderer.ts`
- `lib/invitations/save.test.ts`
- `lib/invitations/schema.ts`
- `lib/invitations/story.test.ts`
- `lib/invitations/story.ts`
- `package.json`
- `supabase/migrations/20261005141419_cinematic_ivory_v3.sql`
- `supabase/tests/cinematic.sql`
- `supabase/tests/run-local.sh`
- `templates/ivory-botanical/v3/experience.ts`
- `templates/ivory-botanical/v3/renderer.ts`
- `templates/ivory-botanical/v3/styles.css`
- `templates/registry.ts`
