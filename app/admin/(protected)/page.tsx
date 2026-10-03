import Link from "next/link";
import { requireAdminSurface } from "@/lib/admin/access";

export default function AdminPage() {
  requireAdminSurface();
  return (
    <main id="studio-main" className="studio-page">
      <header className="page-heading"><div><p className="page-overline">Kshanam studio</p><h1>A beautiful day starts here.</h1><p>Create, refine, and share invitations with care.</p></div></header>
      <div className="form-panel"><h2 className="panel-heading">Your invitation workspace</h2><p className="panel-description">Pick up a draft, review the details, or begin a new story.</p><nav className="row-actions" aria-label="Administration"><Link className="ui-button button-primary" href="/admin/invitations">View invitations</Link><Link className="ui-button button-secondary" href="/admin/invitations/new">New invitation</Link></nav></div>
      <p className="helper">Private operator software. External access protection is required for production.</p>
    </main>
  );
}
