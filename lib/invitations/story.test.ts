import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { cinematicDraft } from "../../fixtures/cinematic.ts";
import { validateDraft } from "./authoring.ts";
import { draftToRenderModel } from "./mapping.ts";
import { InvitationRenderer, prepareInvitation } from "./renderer.ts";
import { resolveTemplate } from "../../templates/registry.ts";
import { storySchema } from "./story.ts";
import { orderedStoryEvents } from "../../templates/ivory-botanical/v3/renderer.ts";
import { invitationFixture } from "../../fixtures/invitation.ts";
import { ivoryCatalog } from "../../templates/catalog.ts";

const source = { templateId: "ivory-botanical", templateVersion: 3, story: cinematicDraft.story,
  version: { title: "Asha & Kiran", locale: "en-IN", timezone: "Asia/Kolkata", welcome: cinematicDraft.welcome, closing: cinematicDraft.closing, primaryEventKey: "primary" },
  people: [{ key: "person-1", name: "Asha", role: "partner", family: null }, { key: "person-2", name: "Kiran", role: "partner", family: null }],
  venues: [{ key: "venue", name: cinematicDraft.venueName, address: cinematicDraft.address, mapUrl: cinematicDraft.mapUrl }],
  events: [{ key: "primary", title: "Wedding", start: "2030-11-10T04:30:00Z", timezone: "Asia/Kolkata", venueKey: "venue", date: "2030-11-10", time: "10:00" }], sections: cinematicDraft.sections,
};
const pin = { id: "ivory-botanical", version: 3 };
const markup = (input: unknown = source) => renderToStaticMarkup(createElement(InvitationRenderer, { data: draftToRenderModel(input), template: pin }));

test("v3 exact pin requires content-only opening; old pins and renderer identities remain intact", () => {
  assert.equal(resolveTemplate(pin.id, 3)?.Renderer.name, "IvoryBotanicalStory");
  assert.equal(resolveTemplate(pin.id, 1)?.Renderer.name, "IvoryBotanical");
  assert.equal(resolveTemplate(pin.id, 2)?.Renderer.name, "IvoryBotanicalMedia");
  assert.equal(resolveTemplate(pin.id, 4), undefined);
  assert.deepEqual(ivoryCatalog.map((item) => item.version), [3]);
  for (const item of ivoryCatalog) assert.ok(resolveTemplate(pin.id, item.version));
  assert.throws(() => prepareInvitation(invitationFixture, pin));
  assert.throws(() => validateDraft({ ...cinematicDraft, story: undefined }));
  assert.throws(() => validateDraft({ ...cinematicDraft, story: { opening: { line: "" } } }));
  for (const story of [{ ...cinematicDraft.story, duration: 4 }, { ...cinematicDraft.story, customer: "private" }, { opening: { line: "Hi", revealEffect: "fade" } }]) assert.equal(storySchema.safeParse(story).success, false);
  validateDraft(cinematicDraft);
});

test("story sequence, combined photo carousel, sorted timeline and RSVP status preserve host content", () => {
  const revision = "00000000-0000-4000-8000-000000000001";
  const media = ["hero", "gallery", "gallery", "audio"].map((role, index) => {
    const id = `00000000-0000-4000-8000-00000000000${index + 2}`;
    return { id, role, order: role === "gallery" ? 3 - index : 0, kind: role === "audio" ? "audio" : "image", mime: role === "audio" ? "audio/mpeg" : "image/webp", width: role === "audio" ? null : 800, height: role === "audio" ? null : 1000, bytes: 10000, alt: role === "audio" ? "" : `Photograph ${index}`, caption: role === "audio" ? "DEV audio sample" : `Caption ${index}`, enabled: true, url: `/media/${revision}/${id}` };
  });
  const html = markup({ ...source, media });
  assert.ok(html.indexOf("Caption 2") < html.indexOf("Caption 1"));
  assert.ok(html.includes('preload="none"') && !html.includes("autoPlay") && !html.includes("autoplay"));
  assert.ok(!html.includes("DEV audio sample") && !html.includes("Play our song") && !html.includes("<small"));
  assert.ok(html.includes('aria-label="Play music"') && html.includes('aria-controls="v3-song"'));
  const ids = ["invitation", "date", "portrait", "countdown", "program", "venue", "dress", "additional", "transport", "stay", "gifts", "rsvp", "closing"].map((id) => html.indexOf(`id="v3-${id}"`));
  assert.ok(ids.every((position, index) => position >= 0 && (!index || position > ids[index - 1])));
  assert.ok(html.indexOf("Welcome &amp; morning tea") < html.indexOf("Lunch in the courtyard"));
  assert.ok(html.includes(cinematicDraft.story.dressCode.women));
  assert.doesNotMatch(html, /story-sprig|story-opening-foliage|story-chapter-ornament|❦/);
  assert.ok(html.includes("Harbour Guesthouse") && html.includes("Check-in:"));
  assert.ok(html.includes('rel="noopener noreferrer"') && html.includes("Find the courtyard"));
  assert.ok(html.includes("Online replies are not available") && html.includes("<fieldset disabled"));
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  assert.ok(markup({ ...source, story: { ...source.story, transportation: { heading: "Travel", instructions: "<script>bad</script>" } } }).includes("&lt;script&gt;"));
  assert.deepEqual(orderedStoryEvents(source.story.program.events).map((e) => e.title), ["Welcome & morning tea", "Wedding ceremony", "Lunch in the courtyard"]);
});

test("optional story sections omit cleanly; unsafe map, event reference and private fields fail closed", () => {
  const html = markup({ ...source, story: { opening: { line: "Our day" } } });
  for (const id of ["date", "countdown", "dress", "additional", "transport", "stay", "rsvp"]) assert.ok(!html.includes(`id="v3-${id}"`));
  for (const mapUrl of ["javascript:alert(1)", "http://example.com", "https://user:pass@example.com"]) assert.throws(() => draftToRenderModel({ ...source, venues: [{ ...source.venues[0], mapUrl }] }));
  assert.equal(storySchema.safeParse({ opening: { line: "Hi" }, program: { heading: "Day", events: [{ title: "Event", start: "2030-11-10T10:00:00Z", description: "Hello", venueId: "missing" }] } }).success, false);
  const model = draftToRenderModel({ ...source, customer: "PRIVATE", payments: "PRIVATE", actor: "PRIVATE" });
  assert.ok(!JSON.stringify(model).includes("PRIVATE"));
  assert.throws(() => draftToRenderModel({ ...source, story: { ...source.story, actor: "PRIVATE" } }));
});

test("reduced motion and no-JS fallbacks retain readable dates; audio does not autoplay", () => {
  const css = readFileSync(new URL("../../templates/ivory-botanical/v3/styles.css", import.meta.url), "utf8");
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /\.story-date-cover \{ display:none; \}/);
  const html = markup();
  assert.ok(html.includes("Skip opening") && html.includes("Reveal the date") && html.includes("<noscript>"));
  assert.ok(html.includes("10 November 2030"));
  assert.ok(html.includes("demo-v3-royal-grace.mp4") && html.includes("scratch-coating") === false);
});

test("calendar exports preserve the event instant and escape host text without injecting ICS properties", async () => {
  const { calendarLinks } = await import("../../templates/ivory-botanical/v3/calendar.ts");
  const links = calendarLinks({ title: "Asha, Kiran\nBEGIN:VEVENT", start: "2030-11-10T10:00:00+05:30", location: "Garden; Courtyard" });
  const google = new URL(links[0].href);
  assert.equal(google.searchParams.get("dates"), "20301110T043000Z/20301110T053000Z");
  const ics = decodeURIComponent(links[3].href.split(",")[1]);
  assert.equal((ics.match(/\r\nBEGIN:VEVENT\r\n/g) ?? []).length, 1);
  assert.ok(ics.includes("SUMMARY:Asha\\, Kiran\\nBEGIN:VEVENT"));
  assert.ok(ics.includes("LOCATION:Garden\\; Courtyard"));
  assert.equal(links.length, 5);
});
