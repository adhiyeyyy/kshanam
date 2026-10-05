"use client";

import type { SourceMedia } from "@/lib/invitations/media-input";
import { StoryEditor } from "./story-editor";
import { MediaEditor } from "./media-editor";
import { useActionState, useState } from "react";
import Link from "next/link";
import type { DraftInput, SectionConfig } from "@/lib/invitations/authoring";
import { storyDefaults } from "@/lib/invitations/story";
import { saveInvitation, publishInvitation } from "./actions";

type Field = Exclude<keyof DraftInput, "sections" | "templateId" | "templateVersion" | "story">;
const groups: { title: string; fields: { key: Field; label: string; type?: string; optional?: boolean; long?: boolean; max: number }[] }[] = [
  { title: "The couple", fields: [{ key: "person1", label: "First partner’s name", max: 140 }, { key: "person2", label: "Second partner’s name", max: 140 }, { key: "family1", label: "First partner’s family or dedication", optional: true, max: 2000 }, { key: "family2", label: "Second partner’s family or dedication", optional: true, max: 2000 }] },
  { title: "The celebration", fields: [{ key: "eventTitle", label: "Event title", max: 300 }, { key: "date", label: "Event date", type: "date", max: 10 }, { key: "time", label: "Start time", type: "time", max: 5 }] },
  { title: "Venue", fields: [{ key: "venueName", label: "Venue name", max: 300 }, { key: "address", label: "Address", long: true, max: 2000 }, { key: "mapUrl", label: "Google Maps URL (HTTPS)", type: "url", optional: true, max: 2048 }] },
  { title: "Invitation copy", fields: [{ key: "welcome", label: "Welcome message", long: true, max: 2000 }, { key: "closing", label: "Closing message", long: true, max: 2000 }] },
  { title: "Invitation settings", fields: [{ key: "slug", label: "Invitation link", max: 80 }, { key: "locale", label: "Language & formatting", max: 35 }, { key: "timezone", label: "Event timezone", max: 100 }] },
];
const groupIds = ["couple", "celebration", "venue", "copy", "settings"];

export function DraftForm({ initial, id = null, editCounter = 0, draftVersionId, publishedVersionId, templateName, templateOptions = [], rules, media = [] }: {
  media?: SourceMedia[]; initial: DraftInput; id?: string | null; editCounter?: number; draftVersionId?: string; publishedVersionId?: string | null; templateName: string;
  templateOptions?: readonly { version: 1 | 2 | 3; label: string }[];
  rules: { type: SectionConfig["type"]; mayDisable: boolean; position: string }[];
}) {
  const [values, setValues] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [operation, setOperation] = useState("save");
  const [saveState, action, saving] = useActionState(saveInvitation.bind(null, id), { error: "" });
  const [publishState, publishAction, publishing] = useActionState(publishInvitation.bind(null, id ?? "", draftVersionId ?? "", editCounter), { error: "" });
  const [mediaBusy, setMediaBusy] = useState(false);
  const [mediaDirty, setMediaDirty] = useState(false);
  const [invalid, setInvalid] = useState<string[]>([]);
  const pending = saving || publishing || mediaBusy;
  const state = operation === "publish" ? publishState : saveState;
  const sectionValue = (type: SectionConfig["type"], change: Partial<SectionConfig>) => {
    setDirty(true);
    setValues((old) => ({ ...old, sections: old.sections.map((s) => s.type === type ? { ...s, ...change } : s) }));
  };
  return <div className="editor-layout">
    <nav className="editor-nav" aria-label="Editor sections">{groups.map((group, index) => <a key={group.title} href={`#editor-${groupIds[index]}`}>{group.title}</a>)}<a href="#editor-sections">Sections</a>{id && <a href="#editor-media">Photos &amp; audio</a>}</nav>
    <div className="editor-body">
  <form id="invitation-form" action={action} aria-busy={pending} className="editor-form" noValidate onSubmit={(event) => {
    if ((event.nativeEvent as SubmitEvent).submitter?.hasAttribute("formnovalidate")) return;
    const fields = Array.from(event.currentTarget.elements).filter((field): field is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement =>
      (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) && !field.disabled && !field.checkValidity());
    setInvalid(fields.map((field) => field.name));
    if (fields.length) { event.preventDefault(); fields[0].scrollIntoView({ block: "center" }); fields[0].focus({ preventScroll: true }); }
  }} onFocusCapture={(event) => {
    const field = event.target;
    const rail = document.querySelector(".editor-actions");
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) || !rail || getComputedStyle(rail).position !== "sticky") return;
    const bounds = field.getBoundingClientRect(), actions = rail.getBoundingClientRect();
    if (bounds.bottom > actions.top && actions.top < window.innerHeight) field.scrollIntoView({ block: "center" });
  }}>
    <input type="hidden" name="editCounter" value={editCounter} />
    <div className="form-status"><p role="status">{publishing ? "Publishing invitation…" : saving ? "Saving draft…" : dirty ? "Unsaved changes" : "Draft information"}</p>{id && <span className={`ui-badge ${publishedVersionId ? "badge-live" : "badge-draft"}`}>{publishedVersionId ? "Live version available" : "Not published"}</span>}</div>
    {invalid.length > 0 && <p role="alert" className="ui-notice notice-error">Complete the highlighted fields before saving.</p>}
    {state.error && <p role="alert" className="ui-notice notice-error">{state.error}
      {state.type === "conflict" && id && <> <a href={`/admin/invitations/${id}`} className="inline-flex min-h-11 items-center underline focus-visible:outline-2 focus-visible:outline-offset-2">Reload latest</a></>}
    </p>}
    {id && publishedVersionId && <p className="ui-notice">Draft edits leave your live invitation unchanged. <a href={`/invite/${initial.slug}`} target="_blank" rel="noopener noreferrer">View live invitation ↗</a></p>}
    <fieldset disabled={pending || mediaDirty}>
      <div className="template-field"><div className="field"><label htmlFor="template">Invitation design</label>
        <select id="template" name="template" className="ui-input" value={`${values.templateId}@${values.templateVersion}`} onChange={(event) => {
          const selected = templateOptions.find((item) => event.target.value === `${initial.templateId}@${item.version}`);
          if (id || !selected) return;
          setDirty(true);
          setValues((old) => ({ ...old, templateVersion: selected.version,
            story: selected.version === 3 ? old.story ?? storyDefaults : undefined,
            sections: selected.version === 1 ? old.sections.filter((section) => section.type !== "gallery") : old.sections.some((section) => section.type === "gallery") ? old.sections : [...old.sections, { type: "gallery", enabled: true, order: 50 }],
          }));
        }}>
          {(id || !templateOptions.length ? [{ version: initial.templateVersion, label: "Saved design" }] : templateOptions).map((template) => <option key={template.version} value={`${initial.templateId}@${template.version}`}>{templateName} · v{template.version} · {template.label}</option>)}
        </select></div><p>Every detail belongs to this design. Your published version stays exactly as it was. <a href={`/templates/ivory-botanical?version=${values.templateVersion}`} target="_blank" rel="noopener noreferrer">Preview this design ↗</a>{id && " This draft keeps its saved design version."}</p></div>
      {groups.map((group, index) => <fieldset key={group.title} className="form-panel" id={`editor-${groupIds[index]}`}>
        <legend>{group.title}</legend>
        {index === 1 && <p className="panel-description">Times use the event timezone in invitation settings.</p>}
        <div className="field-grid">
        {group.fields.map(({ key, label, type, optional, long, max }) => {
          const props = { id: key, name: key, value: values[key], required: !optional, maxLength: max,
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
              setDirty(true); setInvalid((old) => old.filter((name) => name !== key)); setValues((old) => ({ ...old, [key]: event.target.value }));
            }, className: "ui-input", "aria-invalid": invalid.includes(key) || undefined,
            "aria-describedby": key === "slug" || key === "locale" || key === "timezone" || invalid.includes(key) ? `${key}-help` : undefined };
          return <div className={`field ${long || key === "eventTitle" || key === "slug" ? "field-wide" : ""}`} key={key}><label htmlFor={key}>{label}{optional && <span>optional</span>}</label>
            {long ? <textarea {...props} rows={3} className="ui-input resize-none" /> : <input {...props} type={type ?? "text"} readOnly={key === "slug" && id !== null} />}
            {(key === "slug" || key === "locale" || key === "timezone" || invalid.includes(key)) && <small className="helper" id={`${key}-help`}>{invalid.includes(key) ? "Enter a valid value for this field." : key === "slug" ? id ? "This link stays fixed after creation." : "Lowercase letters, numbers, and hyphens. Example: asha-and-kiran" : key === "locale" ? "Formatting code, for example en-IN." : "Use a named timezone, for example Asia/Kolkata."}</small>}</div>;
        })}
        </div>
      </fieldset>)}
      {values.story && <StoryEditor value={values.story} onChange={(story) => { setDirty(true); setValues((old) => ({ ...old, story })); }} />}
      <fieldset className="form-panel" id="editor-sections"><legend>Invitation sections</legend>
        <p className="panel-description">{values.templateVersion === 3 ? "Choose what guests see. This design owns the chapter sequence." : "Choose what guests see and the order it appears. Turning a section off keeps its details saved."}</p>
        {rules.filter(({ type }) => values.sections.some((section) => section.type === type)).map(({ type, mayDisable, position }) => {
          const section = values.sections.find((s) => s.type === type)!;
          return <div key={type} className="section-row">
            {!mayDisable && <input type="hidden" name={`${type}-enabled`} value="on" />}
            <label className="ui-toggle-label">
              <input className="ui-toggle" type="checkbox" name={mayDisable ? `${type}-enabled` : undefined} checked={section.enabled} disabled={!mayDisable}
                onChange={(e) => sectionValue(type, { enabled: e.target.checked })} /> <span>{type.charAt(0).toUpperCase() + type.slice(1)}{!mayDisable && <small className="helper"> · Required</small>}</span>
            </label>
            <div className="section-order"><label htmlFor={`${type}-order`}>Position</label>
            <input id={`${type}-order`} name={`${type}-order`} type="number" min={position === "free" ? 1 : 0} max={position === "free" ? 999 : 1000}
              readOnly={position !== "free" || values.templateVersion === 3} value={section.order} onChange={(e) => sectionValue(type, { order: Number(e.target.value) })} required className="ui-input" /></div>
          </div>;
        })}
      </fieldset>
    </fieldset>
  </form>
    {id && draftVersionId && <MediaEditor id={id} revision={draftVersionId} counter={editCounter} initial={media} disabled={saving || publishing || dirty} onBusy={setMediaBusy} onDirty={setMediaDirty} />}
      <fieldset disabled={pending || mediaDirty} className="editor-actions"><div className="action-group"><button type="submit" form="invitation-form" onClick={() => setOperation("save")} disabled={pending} className="ui-button button-primary">{saving ? "Saving…" : "Save draft"}</button>
      {id && !(dirty || pending || mediaDirty) && <Link href={`/admin/invitations/${id}/preview`} prefetch={false} className="ui-button button-secondary">Preview saved draft</Link>}</div>
      {id && draftVersionId && <button type="submit" form="invitation-form" formAction={publishAction} formNoValidate onClick={() => setOperation("publish")} disabled={pending || dirty || mediaDirty}
        className="ui-button button-secondary publish-button">{publishing ? "Publishing…" : "Publish saved draft"}</button>}
      {id && <p className="helper">{dirty || pending || mediaDirty ? "Save changes before previewing." : "Preview your saved draft, then publish when everything feels right."}</p>}</fieldset>
    </div></div>;
}
