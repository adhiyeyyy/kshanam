import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { defaultSections, eventInstant, validateDraft } from "./authoring.ts";
import { draftToForm, draftToRenderModel } from "./mapping.ts";

const input = {
  slug: "asha-kiran",
  templateId: "ivory-botanical", templateVersion: 1, locale: "en-IN", timezone: "Asia/Kolkata",
  person1: "Asha", person2: "Kiran", family1: "Family one", family2: "", eventTitle: "Wedding",
  date: "2030-11-10", time: "10:00", venueName: "Garden", address: "Garden address", mapUrl: "https://www.google.com/maps?q=Garden",
  welcome: "Welcome", closing: "With love", sections: defaultSections,
};

test("draft validation pins the exact template and rejects unsafe or malformed fields", () => {
  const saved = validateDraft(input);
  assert.equal(saved.startAt, "2030-11-10T04:30:00.000Z");
  assert.equal(saved.templateId, "ivory-botanical"); assert.equal(saved.templateVersion, 1);
  assert.equal(validateDraft({ ...input, mapUrl: "" }).mapUrl, "");
  assert.throws(() => validateDraft({ ...input, mapUrl: "not a URL" }), z.ZodError);
  for (const slug of ["admin", "api", "UPPER", "two spaces", "../other", "ab", "a".repeat(81)]) assert.throws(() => validateDraft({ ...input, slug }));
  for (const change of [{ templateVersion: 2 }, { customerName: "Private customer" }, { phone: "123" }, { email: "bad" }, { date: "2030-02-30" }, { time: "25:00" },
    { timezone: "Unknown/Zone" }, { mapUrl: "javascript:alert(1)" }, { mapUrl: "https://example.com/maps" }]) {
    assert.throws(() => validateDraft({ ...input, ...change }));
  }
});

test("registered section rules preserve optional data and validate reorder positions", () => {
  const changed = input.sections.map((s) => ({ ...s, enabled: s.type !== "welcome", order: s.type === "locations" ? 10 : s.type === "welcome" ? 40 : s.order }));
  assert.equal(validateDraft({ ...input, sections: changed }).welcome, "Welcome");
  for (const sections of [input.sections.slice(1), input.sections.map((s) => ({ ...s, order: 0 })),
    input.sections.map((s) => ({ ...s, enabled: s.type !== "hero" })), input.sections.map((s) => ({ ...s, order: s.type === "closing" ? 15 : s.order }))]) {
    assert.throws(() => validateDraft({ ...input, sections }));
  }
});

test("normalized draft mapping allowlists public content and round-trips form data", () => {
  const stored = {
    id: "00000000-0000-4000-8000-000000000601", slug: input.slug, editCounter: 3, templateId: input.templateId, templateVersion: 1,
    customer: { name: "PRIVATE-CUSTOMER", phone: "+1 202 555 0100", email: "private@example.invalid", notes: "PRIVATE-NOTES" },
    version: { title: "Asha and Kiran", locale: input.locale, timezone: input.timezone, welcome: input.welcome, closing: input.closing, primaryEventKey: "primary" },
    people: [{ key: "person-1", name: input.person1, role: "partner", family: input.family1 }, { key: "person-2", name: input.person2, role: "partner", family: null }],
    venues: [{ key: "venue", name: input.venueName, address: input.address, mapUrl: input.mapUrl }],
    events: [{ key: "primary", title: input.eventTitle, start: eventInstant(input.date, input.time, input.timezone), timezone: input.timezone, venueKey: "venue", date: input.date, time: input.time }],
    sections: input.sections, payment: "PRIVATE-PAYMENT", admin: "PRIVATE-ADMIN",
  };
  const publicData = draftToRenderModel(stored);
  const json = JSON.stringify(publicData);
  for (const privateText of [stored.customer.phone, stored.customer.email, stored.customer.name, "PRIVATE-NOTES", "PRIVATE-PAYMENT", "PRIVATE-ADMIN", "editCounter"]) assert.ok(!json.includes(privateText));
  assert.equal(publicData.people[0].familyText, "Family one");
  assert.deepEqual(draftToForm(stored).input, input);
  const withoutCustomer = { ...stored, customer: undefined };
  assert.deepEqual(draftToForm(withoutCustomer).input, input);
  assert.deepEqual(draftToRenderModel(withoutCustomer), publicData);
  assert.throws(() => draftToRenderModel({ ...stored, templateVersion: 2 }));
});

test("absolute event time respects daylight saving and rejects ambiguous/missing wall times", () => {
  assert.equal(eventInstant("2030-07-01", "10:00", "America/New_York"), "2030-07-01T14:00:00.000Z");
  assert.throws(() => eventInstant("2030-03-10", "02:30", "America/New_York"));
  assert.throws(() => eventInstant("2030-11-03", "01:30", "America/New_York"));
  assert.throws(() => eventInstant("2030-04-07", "01:45", "Australia/Lord_Howe"));
});
