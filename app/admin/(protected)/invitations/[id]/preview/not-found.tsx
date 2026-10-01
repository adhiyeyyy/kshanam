import Link from "next/link";

export default function PreviewNotFound() {
  return <main><h1>Draft Preview unavailable</h1><p>Invitation not found or no active draft is available.</p>
    <Link href="/admin/invitations">Back to invitations</Link></main>;
}
