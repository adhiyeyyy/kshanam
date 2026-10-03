"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SourceMedia } from "@/lib/invitations/media-input";
import { saveMedia } from "./media-actions";

export function MediaEditor({ id, revision, counter, initial, disabled, onBusy, onDirty }: {
  id: string; revision: string; counter: number; initial: SourceMedia[]; disabled: boolean;
  onBusy: (value: boolean) => void; onDirty: (value: boolean) => void;
}) {
  const [items, setItems] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const savedCounter = useRef(counter);
  const [role, setRole] = useState<"hero" | "gallery" | "audio">("hero");
  const [alt, setAlt] = useState("");
  const files = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const update = (value: SourceMedia[]) => { setItems(value); onDirty(true); };
  const persist = async (upload: boolean) => {
    if (lock.current || disabled) return;
    lock.current = true; setBusy(true); onBusy(true); setError("");
    let current = items, expected = savedCounter.current, complete = false;
    try {
      const selected = upload ? Array.from(files.current?.files ?? []) : [];
      if (upload && (!selected.length || (role !== "audio" && !alt.trim()))) { setError("Select files and provide image alt text."); return; }
      for (const file of selected.length ? selected : [null]) {
        const form = new FormData();
        form.set("placements", JSON.stringify(current.map(({ id, role, order, alt, caption, enabled }) => ({ id, role, order, alt, caption, enabled }))));
        if (file) { form.set("file", file); form.set("role", role); form.set("alt", alt); }
        const result = await saveMedia(id, revision, expected, form);
        if (result.error || !result.draft) { setError(result.error || "Reload draft before continuing."); onDirty(true); return; }
        current = result.draft.media; expected = result.draft.editCounter; savedCounter.current = expected;
        setItems(current);
      }
      onDirty(false); complete = true;
    } catch { setError("Unable to save media. Reload to check saved uploads before retrying."); }
    finally { if (complete) router.refresh(); setBusy(false); onBusy(false); lock.current = false; }
  };
  const move = (id: string, direction: number) => {
    const gallery = items.filter((m) => m.role === "gallery").sort((a,b) => a.order-b.order);
    const index = gallery.findIndex((m) => m.id === id), target = index + direction;
    if (target < 0 || target >= gallery.length) return;
    [gallery[index], gallery[target]] = [gallery[target], gallery[index]];
    update([...items.filter((m) => m.role !== "gallery"), ...gallery.map((m, order) => ({ ...m, order }))]);
  };
  return <fieldset disabled={disabled || busy} className="form-panel media-panel" id="editor-media" aria-busy={busy}>
    <legend>Photos &amp; audio</legend>
    <p className="panel-description">A cover to set the mood. A gallery to tell your story. An optional soundtrack.</p>
    {disabled && <p className="ui-notice">Save your invitation details before editing media.</p>}
    <details><summary className="helper">Upload guidelines &amp; audio rights</summary><p className="helper">Images: JPEG, PNG, WebP · 10 MiB each · 40 megapixels. Audio: MP3 · 12 MiB · 10 minutes. Up to 20 gallery images. You are responsible for audio rights/licensing.</p></details>
    {error && <p className="ui-notice notice-error" role="alert">{error} <a href={`/admin/invitations/${id}`}>Reload latest draft</a></p>}
    <div className="media-upload-grid"><div className="field">
    <label htmlFor="media-role">Upload as</label>
    <select id="media-role" value={role} onChange={(e) => setRole(e.target.value as typeof role)} className="ui-input">
      <option value="hero">Hero / cover (replaces current image)</option><option value="gallery">Gallery</option><option value="audio">Audio (replaces current track)</option>
    </select></div>
    {role !== "audio" && <div className="field"><label htmlFor="upload-alt">Describe the image</label><input id="upload-alt" value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={300} className="ui-input" aria-describedby="upload-alt-help" /><small id="upload-alt-help" className="helper">Alt text helps guests using screen readers.</small></div>}
    <div className="field field-wide"><label htmlFor="media-files">Choose {role === "audio" ? "MP3" : "images"}</label><input key={role} ref={files} id="media-files" type="file" multiple={role === "gallery"}
      accept={role === "audio" ? ".mp3,audio/mpeg" : ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"} className="media-file-input" /></div></div>
    <button type="button" onClick={() => void persist(true)} className="ui-button button-secondary">{busy ? "Saving media…" : "Upload media"}</button>
    <div className="media-items">{[...items].sort((a,b) => a.role.localeCompare(b.role) || a.order-b.order).map((item) => <div key={item.id} className={`media-item ${item.kind === "audio" ? "media-audio" : ""}`}>
      {item.kind === "image" ? /* eslint-disable-next-line @next/next/no-img-element -- Already optimized, private derivative delivery. */
        <img src={item.url} width={item.width!} height={item.height!} alt={item.alt} className="media-thumbnail" loading="lazy" />
        : <div className="media-audio"><audio src={item.url} controls preload="none" aria-label={item.caption || "Draft audio"} /></div>}
      <div className={item.kind === "audio" ? "media-audio" : ""}><div className="media-item-heading"><h3>{item.role === "gallery" ? `Gallery image ${item.order + 1}` : item.role === "hero" ? "Hero image" : "Audio track"}</h3><span className="ui-badge">{item.kind === "image" ? "Photo" : item.enabled ? "Enabled" : "Disabled"}</span></div>
      <div className="media-item-fields">{item.kind === "image" && <div className="field"><label htmlFor={`alt-${item.id}`}>Alt text</label><input id={`alt-${item.id}`} value={item.alt} maxLength={300}
        onChange={(e) => update(items.map((m) => m.id === item.id ? { ...m, alt: e.target.value } : m))} className="ui-input" /></div>}
      <div className="field"><label htmlFor={`caption-${item.id}`}>{item.kind === "audio" ? "Track title (optional)" : "Caption (optional)"}</label><input id={`caption-${item.id}`} value={item.caption ?? ""} maxLength={300}
        onChange={(e) => update(items.map((m) => m.id === item.id ? { ...m, caption: e.target.value } : m))} className="ui-input" /></div></div>
      {item.kind === "audio" && <label className="ui-toggle-label"><input className="ui-toggle" type="checkbox" checked={item.enabled}
        onChange={(e) => update(items.map((m) => m.id === item.id ? { ...m, enabled: e.target.checked } : m))} />Enable invitation audio</label>}
      <div className="media-item-actions">{item.role === "gallery" && <><button type="button" disabled={item.order === 0} onClick={() => move(item.id,-1)} className="ui-button button-secondary" aria-label={`Move gallery image ${item.order+1} up`}>↑ Up</button>
        <button type="button" disabled={item.order === items.filter((m) => m.role === "gallery").length-1} onClick={() => move(item.id,1)} className="ui-button button-secondary" aria-label={`Move gallery image ${item.order+1} down`}>↓ Down</button></>}
      <button type="button" onClick={() => update(items.filter((m) => m.id !== item.id).map((m) => m.role === "gallery" ? { ...m, order: items.filter((g) => g.role === "gallery" && g.id !== item.id && g.order < m.order).length } : m))} className="ui-button button-danger">Remove {item.role}</button>
      </div></div>
    </div>)}</div>
    <div className="media-footer"><button type="button" onClick={() => void persist(false)} className="ui-button button-secondary">Save media changes</button>
    <p className="helper">Save media edits before previewing or publishing. Your live invitation stays unchanged.</p></div>
  </fieldset>;
}
