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
  return <fieldset disabled={disabled || busy} className="my-6 border p-3" aria-busy={busy}>
    <legend className="px-1 font-semibold">Media / Gallery</legend>
    <p>Images: JPEG, PNG, WebP · 10 MiB each · 40 megapixels. Audio: MP3 · 12 MiB · 10 minutes. Up to 20 gallery images.</p>
    <p>Uploads upgrade this saved draft to Ivory Botanical v2. Existing live versions stay unchanged. You are responsible for audio rights/licensing.</p>
    {error && <p role="alert">{error} <a className="underline" href={`/admin/invitations/${id}`}>Reload latest draft</a></p>}
    <label htmlFor="media-role">Upload as</label>
    <select id="media-role" value={role} onChange={(e) => setRole(e.target.value as typeof role)} className="min-h-11 border p-2">
      <option value="hero">Hero / cover (replaces current image)</option><option value="gallery">Gallery</option><option value="audio">Audio (replaces current track)</option>
    </select>
    {role !== "audio" && <p><label htmlFor="upload-alt">Alt text for uploaded images</label><input id="upload-alt" value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={300} className="min-h-11 w-full border p-2" /></p>}
    <p><label htmlFor="media-files">Choose {role === "audio" ? "MP3" : "images"}</label><input key={role} ref={files} id="media-files" type="file" multiple={role === "gallery"}
      accept={role === "audio" ? ".mp3,audio/mpeg" : ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"} className="min-h-11 w-full" /></p>
    <button type="button" onClick={() => void persist(true)} className="min-h-11 border px-3">{busy ? "Saving media…" : "Upload media"}</button>
    {[...items].sort((a,b) => a.role.localeCompare(b.role) || a.order-b.order).map((item) => <div key={item.id} className="my-4 border p-3">
      <p>{item.role === "gallery" ? `Gallery image ${item.order + 1}` : item.role === "hero" ? "Hero image" : "Audio track"}</p>
      {item.kind === "image" ? /* eslint-disable-next-line @next/next/no-img-element -- Already optimized, private derivative delivery. */
        <img src={item.url} width={item.width!} height={item.height!} alt={item.alt} className="h-auto max-h-48 max-w-full object-contain" />
        : <audio src={item.url} controls preload="none" aria-label={item.caption || "Draft audio"} />}
      {item.kind === "image" && <p><label htmlFor={`alt-${item.id}`}>Alt text</label><input id={`alt-${item.id}`} value={item.alt} maxLength={300}
        onChange={(e) => update(items.map((m) => m.id === item.id ? { ...m, alt: e.target.value } : m))} className="min-h-11 w-full border p-2" /></p>}
      <p><label htmlFor={`caption-${item.id}`}>{item.kind === "audio" ? "Track title (optional)" : "Caption (optional)"}</label><input id={`caption-${item.id}`} value={item.caption ?? ""} maxLength={300}
        onChange={(e) => update(items.map((m) => m.id === item.id ? { ...m, caption: e.target.value } : m))} className="min-h-11 w-full border p-2" /></p>
      {item.kind === "audio" && <label className="inline-flex min-h-11 items-center gap-2"><input type="checkbox" checked={item.enabled}
        onChange={(e) => update(items.map((m) => m.id === item.id ? { ...m, enabled: e.target.checked } : m))} />Enable invitation audio</label>}
      {item.role === "gallery" && <><button type="button" disabled={item.order === 0} onClick={() => move(item.id,-1)} className="min-h-11 border px-3" aria-label={`Move gallery image ${item.order+1} up`}>Up</button>
        <button type="button" disabled={item.order === items.filter((m) => m.role === "gallery").length-1} onClick={() => move(item.id,1)} className="min-h-11 border px-3" aria-label={`Move gallery image ${item.order+1} down`}>Down</button></>}
      <button type="button" onClick={() => update(items.filter((m) => m.id !== item.id).map((m) => m.role === "gallery" ? { ...m, order: items.filter((g) => g.role === "gallery" && g.id !== item.id && g.order < m.order).length } : m))} className="min-h-11 border px-3">Remove {item.role}</button>
    </div>)}
    <button type="button" onClick={() => void persist(false)} className="min-h-11 border px-3">Save media changes</button>
    <p>Save media edits before preview/publish. Removal detaches draft references; stored orphans await manual maintenance.</p>
  </fieldset>;
}
