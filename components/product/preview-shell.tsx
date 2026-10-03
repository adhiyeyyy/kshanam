"use client";

import Link from "next/link";
import { useState } from "react";

export function PreviewShell({ id }: { id: string }) {
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [loading, setLoading] = useState(true);
  return <>
    <nav className="preview-toolbar" aria-label="Private preview controls">
      <div><Link href={`/admin/invitations/${id}`} prefetch={false} className="ui-button button-ghost">← Back to editor</Link><span className="preview-title">Draft Preview</span><span className="ui-badge badge-draft">Private</span></div>
      <div><div className="viewport-controls" role="group" aria-label="Preview viewport"><button type="button" aria-pressed={viewport === "desktop"} onClick={() => setViewport("desktop")}>Desktop</button><button type="button" aria-pressed={viewport === "mobile"} onClick={() => setViewport("mobile")}>Mobile</button></div><a href={`/admin/invitations/${id}/preview?canvas=1`} target="_blank" rel="noopener noreferrer" className="ui-button button-ghost">Open in new tab ↗</a></div>
    </nav>
    <p className="preview-hint" role="status">{loading ? "Loading saved invitation…" : <>Saved changes are not live. {viewport === "mobile" ? "Mobile preview · up to 390 px wide" : "Desktop preview · fits the available width"}</>}</p>
    <div className="preview-canvas" aria-busy={loading}><div className="preview-frame" data-viewport={viewport}><iframe title="Private invitation preview" src={`/admin/invitations/${id}/preview?canvas=1`} onLoad={() => setLoading(false)} /></div></div>
  </>;
}
