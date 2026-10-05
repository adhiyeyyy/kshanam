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

The ceremonial opening starts with two closed ivory/sage doors and an original monogram seal. Open requests the existing song synchronously in the trusted activation handler, then rotates the doors on their outer hinges over 3.2 seconds. The overlay exits at approximately 3.6 seconds. Skip immediately reveals the framed opening and preserves any existing playback. Reduced motion reveals it immediately on Open. No-JavaScript mode omits the doors and retains a native Skip anchor. Temporary overflow and inert state are restored on completion, Skip and unmount; normal scrolling is never intercepted.

Date reveal parts two botanical paper leaves after a horizontal pointer drag of more than 35 px, a tap on the cover, or the keyboard/button control. The day, month/year and supporting copy have separate visual beats. The date remains available to assistive technology and also appears in the opening/program. Reduced motion and no-JavaScript fallback remove the cover immediately.

One IntersectionObserver triggers chapters and individual event/print entrances, then unobserves them. Four motifs connect the scenes: botanical growth, folded paper, expanding frames and image wipes. The letter reveals paragraph groups; the portrait has a framed crop/scale reveal; countdown containers settle once; timeline titles precede details; venue typography replaces the card; gallery prints reveal individually; the closing returns to the opening frame. Core copy is server-rendered and readable without observer support; no section waits indefinitely for animation. Reduced motion disables all CSS choreography and removes the date cover. No scroll-jacking, canvas, WebGL, animation framework or video background is used.

Gallery images use the existing optimized WebP derivatives, explicit dimensions, asynchronous decoding and lazy loading. A compact persistent “Play our song” control enhances one native audio element after hydration. It exposes play/pause state, supports Enter/Space and visible focus, handles end/error/retry states, uses `preload="none"`, loops the existing track, never plays before a guest gesture, and retains playback position during scrolling. Open and the song control share a synchronous playback request; rejection shows a visible retry state without blocking entrance. Unmount pauses the media element. Native controls remain available without JavaScript. Uploaded-audio licensing responsibility is unchanged.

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

The final art-direction public fixture contains 833 DOM elements (830 in private canvas preview) and three image derivatives totalling 563,804 bytes (104,722 / 314,508 / 144,574 bytes). Maximum dimension is 1600 px. No animation dependency was added. This is a local browser verification, not a physical-phone FPS or field-performance guarantee.

All 31 app tests pass, including four focused V3 tests. All five SQL test suites pass: foundation, authoring, publishing, media, cinematic. Lint, typecheck, production build and whitespace check pass. New DB tests cover story save/projection, V3 retention during media saves, publish/next-draft copying, immutable story content, and private grants.

Secret scan: 18 browser artifacts and six HTML responses; zero server-secret matches. Anonymous customer/version reads and draft RPC calls are denied. All 21 public tables retain RLS. Remote rollback verification rejects modifying the V3 published story. Published source digests remain unchanged after draft edits:

- V1 `dev-test-phase6d-publishing-20261002`: `8cca31ad320579306ccc51127f8de347`.
- V2 `dev-test-phase6e-media-20261003`: `3a9709d0d36865bb57508d4c27a351bb`.
- V3 `dev-test-ivory-v3-20261005`: `4e1df8e58aa028a2b3ab327036019522`.

## Remaining limitations

RSVP submission is deferred. Event/countdown editors accept explicit ISO date/time values with timezone offsets. Native desktop Safari opening, playback, pause, reload and Skip/scrolling smoke checks pass. Safari WebDriver is unavailable because remote automation is disabled; physical iOS/Android and a full Safari automation suite remain unverified. Local URLs require the app servers to remain running. The new migration must be applied before any later application rollout.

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

## Art-direction pass — 5 October 2026

The initial comparison against the supplied recording found a flat opening, copy arriving together, repeated fades, little viewport ownership, a sentence-shaped date, a plain photo frame, a boxed venue, identical travel/stay panels, a mobile gallery grid, native audio chrome and a footer-like ending. The reference was revisited at its opening, letter, date/photo, program and closing beats. Its artwork, composition and music were not copied.

The opening now uses layered original leaves and a double curved frame. Its entry crosses from dark green to warm paper. The letter, date, portrait, countdown, venue and closing have deliberately large scene compositions. Dress uses a quiet split layout; travel aligns left; accommodation shifts inward with a rule. The gallery overlaps unequal prints on desktop and uses alternating widths and crops in one mobile column. The closing simplifies to message, couple signature and returning initials.

Reveals last 500–800 ms; scene/frame/image transitions last 900–1200 ms; the opening completes in 4.5 seconds; button feedback lasts 200 ms. Countdown entrance animation belongs to its existing containers, so second-by-second values do not restart it. Native scrolling remains untouched: no wheel handler, scroll snap, required horizontal scene or scroll-driven layout loop.

Visual iteration found and fixed a wrapping four-digit countdown, an RSVP wrapper/form class collision at 1440px, and decorative overflow from the date leaves and venue foliage. Full public and private-preview journeys were captured and reviewed at 390 × 844, 768 × 844 and 1440 × 844. All 13 chapters, three loaded images, chronological events, countdown date math, map URL, disabled RSVP, keyboard opening/date/audio, drag/tap reveal and continuous audio playback passed with zero console errors and horizontal overflow. Reduced-motion and no-JavaScript journeys also passed at all three widths. No-JavaScript mode retains native audio and readable dates; the live countdown requires JavaScript, with its absolute date still visible.

Two Chromium runs at 390 × 844 with 4× CPU throttling sampled the opening, date reveal and portrait transition. The first captured 478 frame intervals (median 16.7 ms, p95 16.8 ms, maximum 50 ms, one 51 ms long task). The second captured 243 intervals (median 33.3 ms, p95 33.4 ms, maximum 66.7 ms, no long tasks). Browser frame cadence varied between runs; these results do not establish a sustained 60 FPS mobile guarantee. Zero audio media requests occurred before a guest play action. Audio end, failure and retry were checked with the synthetic DEV sample, muted during automated playback. These are local desktop measurements, not a physical-phone or Safari guarantee. No package, font, media asset, schema, RPC, RLS rule, publishing/storage path, admin field or V1/V2 file changed.

The read-only browser check is retained at `templates/ivory-botanical/v3/verify.browser.mjs`. Run against the local production servers with an existing Playwright installation:

```sh
rtk proxy env KSHANAM_PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node templates/ivory-botanical/v3/verify.browser.mjs
```

`KSHANAM_VERIFY_LIVE` and `KSHANAM_VERIFY_PREVIEW` can override the fixture URLs. Screenshots and JSON results go to ignored `work/v3-browser/`; screenshots are review artifacts, not brittle assertions.

All 31 app tests, all five disposable PostgreSQL suites, lint, typecheck, production build and whitespace checks passed. The final secret scan covered 18 client artifacts and six HTML responses with zero matches. Anonymous private reads/RPC remain denied; public admin routes remain 404; old V1/V2 invitations still render. A read-only DEV query reconfirmed all three published-source digests listed above.

The remaining visual difference is the reference’s denser painted ornamentation. V3 deliberately retains its own quieter botanical linework, warmer paper scenes and native navigation. Physical iOS/Android and Safari review remains outstanding.


## Ceremonial opening replacement — 5 October 2026

Only the opening presentation, gesture/audio control, browser verification and this report changed. The supplied recording identifies the DOM-based `emerald-noir` template. Its two-panel perspective and pacing were studied independently; no reference JS/CSS, painted backdrop, music, fonts or proprietary SVG was copied.

Original Kshanam artwork combines carved architectural arch paths, mirrored laurel inlays, layered mouldings, a circular sage/gold monogram seal and the existing Kshanam sprigs around the revealed invitation. The palette remains warm ivory, sage and antique gold. Fourteen deterministic particles disperse during the light shift. There are no new dependencies, video, canvas or WebGL.

The door container uses 1600px perspective. Half-width panels hinge at their outer edges and rotate to -85/+85 degrees over 3.2 seconds with `cubic-bezier(.25,.1,.25,1)`. Seal opacity/scale responds immediately; a radial light layer fades in over two seconds. A 0.4-second overlay opacity animation begins at 3.2 seconds. Its animation-end event releases the overlay; a 3.8-second fallback handles a lost event. The Open handler guards repeat activation and requests `audio.play()` before any state-driven animation, await, timer or completion callback. The persistent audio element does not remount while scrolling; both asynchronous rejection and synchronous playback errors reach the visible retry state. Existing uploaded media and synthetic DEV audio remain unchanged.

Production Chrome verification covered complete public and private-preview journeys at 390 × 844, 768 × 844 and 1440 × 844. Across all six runs, the first playback request occurred 0–0.1 ms after the trusted click capture, before the opening phase changed; there was exactly one request. Overlay completion measured 3648.6–3651.5 ms after activation. A separate instrumented run measured door transform completion at 3247.0/3247.1 ms and overlay removal at 3647.2 ms. These are local desktop browser measurements, not a physical-device latency guarantee.

Closed, moving and revealed compositions were visually reviewed against the supplied recording. All three widths also passed Skip before playback, Skip during playback, forced playback rejection and keyboard retry, repeat-activation guard, Enter/Space, touch activation, navigation/reload, lost animation-event recovery, reduced motion and no-JavaScript journeys. There were no page/console errors, horizontal overflow, stuck overlays, duplicate playback requests or leftover overflow locks. The six complete journeys retain all 13 chapters and three loaded photographs.

A normalized pre/post DOM comparison proves all 13 sections after the opening are identical; only observer markers and ticking countdown values were excluded. V1/V2 renderer/CSS files, content model, migrations, RPCs, RLS, publishing and storage code have no diff. All 31 application tests, all five disposable PostgreSQL suites, lint, typecheck, production build, whitespace checks, surface isolation and secret scans pass. The scan covered 18 client artifacts and six HTML responses with zero server-secret matches. Anonymous private reads and draft RPC remain denied. A read-only DEV query reconfirmed all three published-source digests above and 21/21 public tables with RLS enabled.

Native desktop Safari was exercised through its real UI: closed doors, Open, immediate playing state, revealed frame, Pause, reload and Skip followed by scrolling. Safari WebDriver could not create a session because Allow remote automation is disabled; no settings were changed. Chrome mobile widths are emulated, not physical iOS/Android tests. The remaining reference gap is its dense painted emerald/gold artwork; Kshanam uses independently drawn ivory/sage linework. The exact reference music remains unused because its reuse rights have not been confirmed.

Files in this replacement: `templates/ivory-botanical/v3/experience.ts`, `templates/ivory-botanical/v3/renderer.ts`, `templates/ivory-botanical/v3/styles.css`, `templates/ivory-botanical/v3/verify.browser.mjs`, `docs/IVORY_V3.md`.


## Studio integration and compact audio — 5 October 2026

The studio catalog now presents separate, explicitly numbered Ivory v1, v2 and v3 choices. Each choice links to its exact public design example and to a new draft with that exact version selected. New invitations can select any of the three released pins before their first save; gallery fields and story content follow the selected version. Saved invitations continue to offer only their saved pin. Existing media-upgrade behavior, exact renderer resolution, published snapshots, revision history and optimistic concurrency remain unchanged. Unknown catalog versions return 404 rather than selecting a fallback.

`/templates/ivory-botanical?version=3` uses fictional public design-example content, the actual v3 renderer, ceremonial doors and an interactive date reveal. The unversioned example retains v1. Preview-specific CSS removes the guest shell's negative margin and excludes story headings from marketing typography without changing guest invitations or v1/v2 presentation.

The large floating song/title pill is removed. A 44px circular icon remains for the existing play/pause requirement and accessible retry. It has keyboard support, visible focus, state-specific accessible names, and a screen-reader error description. Failure changes its icon and name to Retry music; successful playback clears the error. Track titles are not passed to the client audio component or rendered in its markup, so the synthetic DEV track label is absent from v3 guest HTML, including hydration props. Without JavaScript, native controls appear inline at the end of the invitation rather than floating over it.

Open still calls `audio.play()` synchronously in the trusted activation handler. No music plays before a gesture. Skip before Open remains silent; Skip during playback leaves music running. One persistent audio element retains playback while scrolling. Audio errors never block the opening and allow a fresh gesture to retry.

No schema, migration, RPC, RLS, storage, release metadata, dependency or v1/v2 template file changes were needed. Existing published-source digests remain exactly those listed above; the database retains released `ivory-botanical@1`, `@2` and `@3` records and 21/21 public tables with RLS enabled.

The retained `verify.studio.mjs` check creates and publishes a fictional invitation through the real studio on a DEV configuration. It verifies catalog selection, all three new-draft options, saved draft preview, v3 publication/live rendering, private draft edits, restoration of original copy, explicit demo versions, unknown-pin rejection and mobile layout. It intentionally leaves the fictional verification record available for inspection. Run with the same existing Playwright module as `verify.browser.mjs`; output is written to ignored `work/v3-browser/studio-results.json`.

Validation: 32 application tests (including environment, surface and story suites), all five disposable PostgreSQL suites, lint, explicit typecheck, production build and whitespace checks passed. Complete guest/private-preview journeys passed at 390, 768 and 1440px with all 13 chapters, three loaded photographs and no browser errors. Open playback, persistent scrolling, Skip, forced failure/retry, repeat activation, keyboard/touch, lost-event recovery, reduced motion and no-JavaScript checks passed. The studio selection/save/preview/publish/live/draft-isolation check passed. Secret scanning covered 111 source files, 18 client artifacts and nine HTML responses with zero matches; anonymous private reads and draft RPC remained denied. Public studio routes, including the catalog and version-specific creation route, return 404.

Verified studio-created DEV fixture:
- Private preview: http://127.0.0.1:3102/admin/invitations/b934a95d-a20d-4ac2-b7ac-a621da0c5dfa/preview
- Live: http://127.0.0.1:3101/invite/dev-test-ivory-studio-v3-1791220334447
- Catalog example: http://127.0.0.1:3101/templates/ivory-botanical?version=3

The existing full-media DEV invitation and preview URLs above remain available for checking the compact audio control. Local servers now run from current main. No production deployment occurred. Physical iOS/Android and a full Safari automation run remain unverified in this integration pass.
