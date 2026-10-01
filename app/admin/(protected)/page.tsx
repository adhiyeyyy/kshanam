import Link from "next/link";
import { requireAdminSurface } from "@/lib/admin/access";

export default function AdminPage() {
  requireAdminSurface();
  return (
    <main>
      <h1>Administration</h1>
      <p>Private operator software. External access protection is required for production.</p>
      <nav aria-label="Administration">
        <ul><li><Link href="/admin/invitations">Invitations</Link></li>
          <li><Link href="/admin/templates">Templates</Link></li></ul>
      </nav>
    </main>
  );
}
