import Link from "next/link";

export default function PreviewNotFound() {
  return <main className="studio-page"><header className="page-heading"><h1>Draft Preview unavailable</h1></header><p className="ui-notice">Invitation not found or no active draft is available.</p>
    <Link className="ui-button button-secondary" href="/admin/invitations">Back to invitations</Link></main>;
}
