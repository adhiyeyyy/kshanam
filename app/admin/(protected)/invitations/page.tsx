import Link from "next/link";
import { DraftServiceError, listDrafts } from "@/lib/invitations/drafts";
import { createServiceClient } from "@/lib/supabase/service";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.generated";

export const metadata = { title: "Invitations" };

export default async function InvitationsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const query = await searchParams;
  const page = /^\d{1,5}$/.test(query.page ?? "") ? Number(query.page) : 0;
  let rows;
  try { rows = await listDrafts(page); }
  catch (error) {
    if (!(error instanceof DraftServiceError)) throw error;
    return <main id="studio-main" className="studio-page"><header className="page-heading"><h1>Invitations</h1></header><p role="alert" className="ui-notice notice-error">{error.message}</p><Link className="ui-button button-secondary" href="/admin">Administration</Link></main>;
  }
  // Read-only display enrichment, bounded by the existing 50-row page. No RPC/data changes.
  const versions = rows.flatMap((row) => row.draft_version_id ? [row.draft_version_id] : []);
  // The shared transport narrows its compile-time contract to RPCs; this projection uses the generated table contract.
  const client = createServiceClient() as unknown as SupabaseClient<Database>;
  const { data: dates } = versions.length ? await client.from("events").select("version_id,start_at,timezone").in("version_id", versions).eq("event_key", "primary") : { data: [] };
  return <main id="studio-main" className="studio-page">
    <header className="page-heading"><div><h1>Invitations</h1><p>Every celebration, thoughtfully organised.</p></div><Link className="ui-button button-primary" href="/admin/invitations/new">+ New invitation</Link></header>
    <div className="list-summary"><span>All invitations</span><span>{rows.length} on this page</span></div>
    {rows.length === 0 ? <div className="empty-state"><h2>{page ? "No invitations on this page" : "Your next story starts here"}</h2><p>{page ? "Return to the previous page to see your invitations." : "Create an invitation draft. You can refine every detail before it goes live."}</p><Link className="ui-button button-primary" href={page ? `/admin/invitations?page=${page - 1}` : "/admin/invitations/new"}>{page ? "Previous page" : "Create an invitation"}</Link></div> : <ul className="invitation-list" aria-label="Invitations and publication status">
      {rows.map((row) => {
        const editable = row.draft_version_id && row.lifecycle_state !== "archived";
        const live = row.published_version_id && row.lifecycle_state === "published";
        const event = dates?.find((event) => event.version_id === row.draft_version_id);
        return <li className="invitation-row" key={row.id}>
          <div><h2 className="invitation-title">{editable ? <Link href={`/admin/invitations/${row.id}`}>{row.title}</Link> : row.title}</h2><p className="invitation-slug">{row.slug}</p></div>
          <div className="row-detail row-event">{event ? <time dateTime={event.start_at}>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: event.timezone }).format(new Date(event.start_at))}</time> : "Date unavailable"}<small>{row.template_id === "ivory-botanical" ? `Ivory Botanical · v${row.template_version}` : "Template unavailable"}</small></div>
          <div className="row-status"><span className={`ui-badge ${live ? "badge-live" : "badge-draft"}`}>{live ? "Published" : row.lifecycle_state === "archived" ? "Archived" : row.lifecycle_state === "unpublished" ? "Unpublished" : "Draft"}</span>{live && <small className="helper" style={{ display: "block", marginTop: 5 }}>Editable draft</small>}</div>
          <div className="row-detail row-updated"><time dateTime={row.updated_at}>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(row.updated_at))}</time><small>Updated {new Intl.DateTimeFormat("en-IN", { timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(row.updated_at))} IST</small></div>
          <nav className="row-actions" aria-label={`Actions for ${row.title}`}>
            {editable && <><Link className="ui-button button-secondary" href={`/admin/invitations/${row.id}`} aria-label={`Edit ${row.title}`}>Edit</Link><Link className="ui-button button-ghost" href={`/admin/invitations/${row.id}/preview`} prefetch={false} aria-label={`Preview ${row.title}`}>Preview</Link></>}
            {live && <a className="ui-button button-ghost" href={`/invite/${row.slug}`} target="_blank" rel="noopener noreferrer" aria-label={`Live invitation for ${row.title} (opens in a new tab)`}>Live ↗</a>}
          </nav>
        </li>;
      })}
    </ul>}
    <nav aria-label="Invitation pages" className="list-pagination">
      {page > 0 && <Link className="ui-button button-secondary" href={`/admin/invitations?page=${page - 1}`}>← Previous</Link>}<span>Page {page + 1}</span>
      {rows.length === 50 && <Link className="ui-button button-secondary" href={`/admin/invitations?page=${page + 1}`}>Next →</Link>}
    </nav>
  </main>;
}
