import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fixtureTemplate, invitationFixture } from "../../fixtures/invitation.ts";
import { resolveTemplate } from "../../templates/registry.ts";
import { invitationSchema, themeSchema } from "./schema.ts";
import { InvitationConfigurationError, InvitationRenderer, prepareInvitation } from "./renderer.ts";
import { countdownUnits } from "../../components/invitation/countdown.ts";

test("template resolution requires an exact known ID and version", () => {
  assert.equal(resolveTemplate("ivory-botanical", 1)?.version, 1);
  for (const pin of [{ id: "missing", version: 1 }, { id: "ivory-botanical", version: 3 }, { id: "ivory-botanical" }]) {
    assert.throws(() => prepareInvitation(invitationFixture, pin), InvitationConfigurationError);
  }
});

test("enabled order is deterministic, disabled sections omitted, input is unchanged", () => {
  const input = structuredClone(invitationFixture);
  input.sections.reverse();
  const before = structuredClone(input);
  const first = prepareInvitation(input, fixtureTemplate);
  assert.deepEqual(first.sections.map((s) => s.id), ["hero", "welcome", "events", "locations", "closing"]);
  assert.deepEqual(first.sections, prepareInvitation(input, fixtureTemplate).sections);
  assert.deepEqual(input, before);
});

test("unsupported types are rejected even if disabled", () => {
  assert.throws(() => prepareInvitation({ ...invitationFixture, sections: [
    ...invitationFixture.sections, { id: "unsupported", type: "rsvp", enabled: false, order: 100, content: {} },
  ] }, fixtureTemplate), InvitationConfigurationError);
});

test("required sections and fixed endpoints cannot be disabled, removed or reordered", () => {
  const disabled = structuredClone(invitationFixture);
  disabled.sections[0].enabled = false;
  assert.throws(() => prepareInvitation(disabled, fixtureTemplate), InvitationConfigurationError);
  const missing = { ...invitationFixture, sections: invitationFixture.sections.filter((s) => s.type !== "events") };
  assert.throws(() => prepareInvitation(missing, fixtureTemplate), InvitationConfigurationError);
  const reordered = structuredClone(invitationFixture);
  reordered.sections[0].order = 60;
  assert.throws(() => prepareInvitation(reordered, fixtureTemplate), InvitationConfigurationError);
  const duplicate = structuredClone(invitationFixture);
  duplicate.sections[1].order = 0;
  assert.equal(invitationSchema.safeParse(duplicate).success, false);
});

test("schema rejects private fields, malformed dates and broken references", () => {
  assert.equal(invitationSchema.safeParse(invitationFixture).success, true);
  const cases = [
    { ...invitationFixture, customer: { phone: "private" } },
    { ...invitationFixture, people: [{ ...invitationFixture.people[0], notes: "private" }] },
    { ...invitationFixture, events: [{ ...invitationFixture.events[0], start: "not-a-date" }] },
    { ...invitationFixture, events: [{ ...invitationFixture.events[0], timezone: "Unknown/Zone" }] },
    { ...invitationFixture, events: [{ ...invitationFixture.events[0], venueId: "missing" }] },
    { ...invitationFixture, metadata: { ...invitationFixture.metadata, primaryEventId: "missing" } },
    { ...invitationFixture, people: [invitationFixture.people[0], invitationFixture.people[0]] },
  ];
  for (const value of cases) assert.equal(invitationSchema.safeParse(value).success, false);
});

test("media and theme contracts reject unsafe URLs, missing alt text and arbitrary CSS", () => {
  const image = { id: "photo", kind: "image", url: "https://example.invalid/photo.webp", width: 800, height: 600, decorative: false, alt: "Fictional couple" };
  assert.equal(invitationSchema.safeParse({ ...invitationFixture, media: [image] }).success, true);
  for (const invalid of [{ ...image, alt: "" }, { ...image, url: "javascript:alert(1)" }, { ...image, url: `${image.url}?token=private` }, { ...image, decorative: true }]) {
    assert.equal(invitationSchema.safeParse({ ...invitationFixture, media: [invalid] }).success, false);
  }
  const theme = resolveTemplate("ivory-botanical", 1)!.theme;
  assert.equal(themeSchema.safeParse({ ...theme, accent: "url(https://example.invalid)" }).success, false);
  assert.equal(theme.motion, "none");
});

test("semantic render has one main/H1, visible date/venue, escaped text and safe errors", () => {
  const html = renderToStaticMarkup(createElement(InvitationRenderer, { data: invitationFixture, template: fixtureTemplate }));
  assert.equal((html.match(/<main\b/g) ?? []).length, 1);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  assert.ok(html.includes('aria-labelledby="section-events-heading"'));
  assert.ok(html.includes("Example Garden") && html.includes('dateTime="2030-11-10T10:00:00+05:30"'));
  assert.ok(!html.includes('id="section-countdown"'));
  const input = { ...invitationFixture, metadata: { ...invitationFixture.metadata, title: "<script>unsafe</script>" } };
  assert.ok(!renderToStaticMarkup(createElement(InvitationRenderer, { data: input, template: fixtureTemplate })).includes("<script>"));
  const unavailable = renderToStaticMarkup(createElement(InvitationRenderer, { data: { secret: "DO-NOT-LEAK" }, template: fixtureTemplate }));
  assert.ok(unavailable.includes("Invitation unavailable") && !unavailable.includes("DO-NOT-LEAK"));
});

test("countdown uses elapsed seconds across offsets and clamps the past to zero", () => {
  const target = "2030-11-10T10:00:00+05:30";
  const end = Date.parse(target);
  assert.deepEqual(countdownUnits(target, end - 90061000), [1, 1, 1, 1]);
  assert.deepEqual(countdownUnits(target, Date.parse("2030-11-10T04:30:00Z")), [0, 0, 0, 0]);
  assert.deepEqual(countdownUnits(target, end + 1000), [0, 0, 0, 0]);
});

test("optional map links are safe and descriptions render as text", () => {
  for (const mapUrl of ["javascript:alert(1)", "http://example.com", "https://user:secret@example.com"]) {
    assert.equal(invitationSchema.safeParse({ ...invitationFixture, venues: [{ ...invitationFixture.venues[0], mapUrl }] }).success, false);
  }
  const input = { ...invitationFixture,
    venues: [{ ...invitationFixture.venues[0], mapUrl: "https://www.google.com/maps?q=Garden" }],
    events: [{ ...invitationFixture.events[0], description: "<script>unsafe</script>" }],
  };
  const html = renderToStaticMarkup(createElement(InvitationRenderer, { data: input, template: fixtureTemplate }));
  assert.ok(html.includes('rel="noopener noreferrer"') && html.includes("View map"));
  assert.ok(html.includes("&lt;script&gt;") && !html.includes("<script>"));
  const withoutMap = { ...input, venues: input.venues.map(({ id, name, address }) => ({ id, name, address })) };
  assert.ok(!renderToStaticMarkup(createElement(InvitationRenderer, { data: withoutMap, template: fixtureTemplate })).includes("View map"));
});


test("reference demo audio is allowed exactly; arbitrary static and remote audio remain rejected", () => {
  for (const [url, valid] of [
    ["/templates/ivory-botanical/v3/reference-song-16604c7d9eb7.mp3", true],
    ["/templates/ivory-botanical/v3/reference-song-e5e1585a59c0.mp3", true],
    ["/templates/ivory-botanical/v3/other.mp3", false],
    ["https://example.com/song.mp3", false],
    ["/templates/ivory-botanical/v3/reference-song-16604c7d9eb7.mp3?token=private", false],
  ] as const) assert.equal(invitationSchema.safeParse({ ...invitationFixture, audio: { url, title: "Music", enabled: true } }).success, valid);
});
