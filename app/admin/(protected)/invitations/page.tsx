import Link from "next/link";
import { DraftServiceError, listDrafts } from "@/lib/invitations/drafts";

export default async function InvitationsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const query = await searchParams;
  const page = /^\d{1,5}$/.test(query.page ?? "") ? Number(query.page) : 0;
  let rows;
  try { rows = await listDrafts(page); }
  catch (error) {
    if (!(error instanceof DraftServiceError)) throw error;
    return <main><h1>Invitations</h1><p role="alert">{error.message}</p><Link href="/admin">Administration</Link></main>;
  }
  return <main>
    <h1>Invitations</h1>
    <nav aria-label="Invitation actions" className="my-4 flex flex-wrap gap-6"><Link href="/admin">Administration</Link><Link href="/admin/invitations/new">New invitation</Link></nav>
    {rows.length === 0 ? <p>No invitations on this page.</p> : <div className="overflow-x-auto">
      <table className="w-full text-left"><caption className="sr-only">Invitation drafts and publication status</caption>
        <thead><tr>{["Customer", "Slug", "Template", "Draft", "Published", "Updated", "Action"].map((label) => <th scope="col" className="border p-2" key={label}>{label}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id}>
          <td className="border p-2">{row.customer_name}</td><td className="border p-2">{row.slug}</td>
          <td className="border p-2">{row.template_id ? `${row.template_id}@${row.template_version}` : "Unavailable"}</td>
          <td className="border p-2">{row.draft_version_id ? "Editable draft" : "No draft"}{row.lifecycle_state === "archived" ? " · archived" : ""}</td>
          <td className="border p-2">{row.published_version_id ? row.lifecycle_state === "published" ? "Live" : "History exists" : "Never published"}</td>
          <td className="border p-2"><time dateTime={row.updated_at}>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(row.updated_at))}</time></td>
          <td className="border p-2">{row.draft_version_id && row.lifecycle_state !== "archived" ? <Link href={`/admin/invitations/${row.id}`} aria-label={`Edit ${row.customer_name}`}>Edit</Link> : "—"}</td>
        </tr>)}</tbody>
      </table>
    </div>}
    <nav aria-label="Invitation pages" className="my-4 flex gap-6">
      {page > 0 && <Link href={`/admin/invitations?page=${page - 1}`}>Previous</Link>}
      {rows.length === 50 && <Link href={`/admin/invitations?page=${page + 1}`}>Next</Link>}
    </nav>
  </main>;
}
