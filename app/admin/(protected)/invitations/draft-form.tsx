"use client";

import type { SourceMedia } from "@/lib/invitations/media-input";
import { MediaEditor } from "./media-editor";
import { useActionState, useState } from "react";
import Link from "next/link";
import type { DraftInput, SectionConfig } from "@/lib/invitations/authoring";
import { saveInvitation, publishInvitation } from "./actions";

type Field = Exclude<keyof DraftInput, "sections" | "templateId" | "templateVersion">;
const groups: { title: string; fields: { key: Field; label: string; type?: string; optional?: boolean; long?: boolean; max: number }[] }[] = [
  { title: "Invitation", fields: [{ key: "slug", label: "Slug — lowercase letters, numbers and hyphens", max: 80 }, { key: "locale", label: "Locale (for example en-IN)", max: 35 }, { key: "timezone", label: "Timezone (for example Asia/Kolkata)", max: 100 }] },
  { title: "People", fields: [{ key: "person1", label: "Person 1 display name", max: 140 }, { key: "family1", label: "Person 1 family/subtext", optional: true, max: 2000 }, { key: "person2", label: "Person 2 display name", max: 140 }, { key: "family2", label: "Person 2 family/subtext", optional: true, max: 2000 }] },
  { title: "Primary event", fields: [{ key: "eventTitle", label: "Event title", max: 300 }, { key: "date", label: "Event date", type: "date", max: 10 }, { key: "time", label: "Start time in the selected timezone", type: "time", max: 5 }] },
  { title: "Venue", fields: [{ key: "venueName", label: "Venue name", max: 300 }, { key: "address", label: "Address", long: true, max: 2000 }, { key: "mapUrl", label: "Google Maps URL (HTTPS)", type: "url", optional: true, max: 2048 }] },
  { title: "Invitation copy", fields: [{ key: "welcome", label: "Welcome message", long: true, max: 2000 }, { key: "closing", label: "Closing message", long: true, max: 2000 }] },
];

export function DraftForm({ initial, id = null, editCounter = 0, draftVersionId, publishedVersionId, templateName, rules, media = [] }: {
  media?: SourceMedia[]; initial: DraftInput; id?: string | null; editCounter?: number; draftVersionId?: string; publishedVersionId?: string | null; templateName: string;
  rules: { type: SectionConfig["type"]; mayDisable: boolean; position: string }[];
}) {
  const [values, setValues] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [operation, setOperation] = useState("save");
  const [saveState, action, saving] = useActionState(saveInvitation.bind(null, id), { error: "" });
  const [publishState, publishAction, publishing] = useActionState(publishInvitation.bind(null, id ?? "", draftVersionId ?? "", editCounter), { error: "" });
  const [mediaBusy, setMediaBusy] = useState(false);
  const [mediaDirty, setMediaDirty] = useState(false);
  const pending = saving || publishing || mediaBusy;
  const state = operation === "publish" ? publishState : saveState;
  const sectionValue = (type: SectionConfig["type"], change: Partial<SectionConfig>) => {
    setDirty(true);
    setValues((old) => ({ ...old, sections: old.sections.map((s) => s.type === type ? { ...s, ...change } : s) }));
  };
  return <>
    {id && draftVersionId && <MediaEditor id={id} revision={draftVersionId} counter={editCounter} initial={media} disabled={saving || publishing || dirty} onBusy={setMediaBusy} onDirty={setMediaDirty} />}
  <form action={action} aria-busy={pending} className="max-w-2xl">
    <input type="hidden" name="editCounter" value={editCounter} />
    <p role="status">{publishing ? "Publishing invitation…" : saving ? "Saving draft…" : dirty ? "Unsaved changes" : "Draft information"}</p>
    {state.error && <p role="alert" className="border p-3">{state.error}
      {state.type === "conflict" && id && <> <a href={`/admin/invitations/${id}`} className="inline-flex min-h-11 items-center underline focus-visible:outline-2 focus-visible:outline-offset-2">Reload latest</a></>}
    </p>}
    {id && <p>Draft · {publishedVersionId ? <>Published version available. <a href={`/invite/${initial.slug}`} target="_blank" rel="noopener noreferrer" className="underline">View live invitation</a> <span className="break-all">/invite/{initial.slug}</span></> : "Not published"}</p>}
    <fieldset disabled={pending || mediaDirty}>
      <p><label htmlFor="template">Template</label><br />
        <select id="template" name="template" className="min-h-11 w-full border p-2" defaultValue={`${initial.templateId}@${initial.templateVersion}`}>
          <option value={`${initial.templateId}@${initial.templateVersion}`}>{templateName} · version {initial.templateVersion}</option>
        </select></p>
      {groups.map((group) => <fieldset key={group.title} className="my-6 border p-3">
        <legend className="px-1 font-semibold">{group.title}</legend>
        {group.fields.map(({ key, label, type, optional, long, max }) => {
          const props = { id: key, name: key, value: values[key], required: !optional, maxLength: max,
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
              setDirty(true); setValues((old) => ({ ...old, [key]: event.target.value }));
            }, className: "min-h-11 w-full border p-2 focus-visible:outline-2 focus-visible:outline-offset-2" };
          return <p key={key}><label htmlFor={key}>{label}{optional ? " (optional)" : ""}</label><br />
            {long ? <textarea {...props} rows={3} /> : <input {...props} type={type ?? "text"} readOnly={key === "slug" && id !== null} />}
            {key === "slug" && id && <small>Slugs remain fixed after creation.</small>}</p>;
        })}
      </fieldset>)}
      <fieldset className="my-6 border p-3"><legend className="px-1 font-semibold">Sections</legend>
        <p>Unique positions control order. Hero is first; closing is last. Disabled sections retain their information.</p>
        {rules.map(({ type, mayDisable, position }) => {
          const section = values.sections.find((s) => s.type === type)!;
          return <div key={type} className="my-3 flex flex-wrap items-center gap-3">
            {!mayDisable && <input type="hidden" name={`${type}-enabled`} value="on" />}
            <label className="inline-flex min-h-11 items-center gap-2">
              <input type="checkbox" name={mayDisable ? `${type}-enabled` : undefined} checked={section.enabled} disabled={!mayDisable}
                onChange={(e) => sectionValue(type, { enabled: e.target.checked })} /> {type}{!mayDisable ? " (required)" : ""}
            </label>
            <label htmlFor={`${type}-order`}>Position</label>
            <input id={`${type}-order`} name={`${type}-order`} type="number" min={position === "free" ? 1 : 0} max={position === "free" ? 999 : 1000}
              readOnly={position !== "free"} value={section.order} onChange={(e) => sectionValue(type, { order: Number(e.target.value) })} required className="min-h-11 w-24 border p-2" />
          </div>;
        })}
      </fieldset>
      <button type="submit" onClick={() => setOperation("save")} disabled={pending} className="min-h-11 border px-4 py-2 disabled:opacity-50">{saving ? "Saving…" : "Save draft"}</button>
      {id && draftVersionId && <button type="submit" formAction={publishAction} formNoValidate onClick={() => setOperation("publish")} disabled={pending || dirty || mediaDirty}
        className="ml-3 min-h-11 border px-4 py-2 disabled:opacity-50">{publishing ? "Publishing…" : "Publish saved draft"}</button>}
      {id && <p>{dirty || pending || mediaDirty ? "Save changes before previewing." : <Link href={`/admin/invitations/${id}/preview`} prefetch={false} className="inline-flex min-h-11 items-center focus-visible:outline-2 focus-visible:outline-offset-2">Preview saved draft</Link>}</p>}
    </fieldset>
  </form></>;
}
