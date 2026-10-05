"use client";

import type { StoryContent } from "@/lib/invitations/story";

const groups = {
  opening: { line: "A moment, made forever", familyLine: "" },
  letter: { heading: "With full hearts", secondaryParagraph: "" },
  dateReveal: { heading: "A date to remember", supportingLine: "" },
  countdown: { heading: "Every moment brings us closer", target: "" },
  program: { heading: "The wedding day", events: [{ title: "", start: "", description: "", venueId: "venue" }] },
  venue: { heading: "Where we gather", note: "", mapLabel: "View map" },
  dressCode: { heading: "Dress for the occasion", women: "", men: "", note: "" },
  additionalEvents: { heading: "Before the wedding", events: [{ title: "", start: "", description: "", venue: "" }] },
  transportation: { heading: "Getting there", instructions: "" },
  accommodation: { heading: "Stay a little longer", information: "", checkInOut: "" },
  gallery: { heading: "Our moments" },
  rsvp: { heading: "Will you join us?", attendanceQuestion: "Can you attend?", guestNameLabel: "Your name", messageLabel: "A note for us", submitLabel: "Send reply", acceptLabel: "Yes", declineLabel: "No" },
  closing: { heading: "Until we meet", signature: "" },
} as const;
const labels: Record<string, string> = { opening: "Opening", letter: "Invitation letter", dateReveal: "Date reveal", countdown: "Countdown", program: "Wedding program", venue: "Venue copy", dressCode: "Dress code", additionalEvents: "Additional events", transportation: "Transportation", accommodation: "Accommodation", gallery: "Gallery heading", rsvp: "RSVP copy", closing: "Closing copy", line: "Opening line", familyLine: "Family line (optional)", heading: "Heading", secondaryParagraph: "Secondary paragraph (optional)", supportingLine: "Supporting line (optional)", target: "Countdown target (ISO date/time with offset)", note: "Note (optional)", mapLabel: "Map button label", women: "Women’s guidance", men: "Men’s guidance", instructions: "Transport instructions", information: "Stay information", checkInOut: "Check-in/out note (optional)", signature: "Signature (optional)", attendanceQuestion: "Attendance question", guestNameLabel: "Guest-name label", messageLabel: "Message label", submitLabel: "Submit label", acceptLabel: "Accept label", declineLabel: "Decline label", title: "Event title", start: "Event start (ISO date/time with offset)", description: "Description" };
type GroupKey = keyof typeof groups;
type EventCopy = { title: string; start: string; description: string; venueId?: "venue"; venue?: string };

export function StoryEditor({ value, onChange }: { value: StoryContent; onChange: (value: StoryContent) => void }) {
  const update = (key: GroupKey, next: unknown) => onChange({ ...value, [key]: next } as StoryContent);
  const fields = (record: Record<string, unknown>, prefix: string, change: (next: Record<string, unknown>) => void) => Object.entries(record).filter(([key]) => key !== "events" && key !== "venueId").map(([key, item]) =>
    <div className="field field-wide" key={key}><label htmlFor={`${prefix}-${key}`}>{key === "venue" ? "Event venue" : labels[key] ?? key}</label>
      <textarea id={`${prefix}-${key}`} value={String(item ?? "")} rows={key === "heading" || key === "start" || key === "target" ? 1 : 3} maxLength={key === "heading" ? 300 : 2000} className="ui-input"
        onChange={(event) => change({ ...record, [key]: event.target.value })} />
      {(key === "start" || key === "target") && <small className="helper">Example: 2030-11-10T10:00:00+05:30. Include the timezone offset.</small>}</div>);
  return <fieldset className="form-panel" id="editor-story"><legend>Story content</legend>
    <p className="panel-description">Write the invitation’s chapters. This design arranges their presentation. Media stays in Photos &amp; audio.</p>
    <input type="hidden" name="story" value={JSON.stringify(value)} />
    {(Object.keys(groups) as GroupKey[]).map((key) => {
      const current = value[key];
      const record = current ? { ...groups[key], ...current } as Record<string, unknown> : undefined;
      const events = record?.events as EventCopy[] | undefined;
      return <fieldset key={key} className="form-panel"><legend>{labels[key]}</legend>
        {key !== "opening" && <label className="ui-toggle-label"><input type="checkbox" checked={Boolean(current)} onChange={(event) => update(key, event.target.checked ? structuredClone(groups[key]) : undefined)} /> Include this content</label>}
        {record && <div className="field-grid">{fields(record, `story-${key}`, (next) => update(key, next))}</div>}
        {events && <>{events.map((item, index) => <fieldset key={index} className="form-panel"><legend>Event {index + 1}</legend>
          <div className="field-grid">{fields(item, `story-${key}-${index}`, (next) => update(key, { ...record, events: events.map((old, i) => i === index ? next : old) }))}</div>
          {item.venueId && <p className="helper">Uses the invitation venue above.</p>}
          <button type="button" className="ui-button button-secondary" disabled={events.length === 1} onClick={() => update(key, { ...record, events: events.filter((_, i) => i !== index) })}>Remove event</button>
        </fieldset>)}<button type="button" className="ui-button button-secondary" disabled={events.length >= 20} onClick={() => update(key, { ...record, events: [...events, { title: "", start: "", description: "", ...(key === "program" ? { venueId: "venue" } : { venue: "" }) }] })}>Add event</button></>}
      </fieldset>;
    })}
  </fieldset>;
}
