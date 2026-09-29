import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";
import { logout } from "../login/actions";

export default async function AdminPage() {
  const admin = await requireAdmin();
  return (
    <main>
      <h1>Administration</h1>
      <p>Signed in as {admin.displayName}.</p>
      <nav aria-label="Administration">
        <ul><li><Link href="/admin/invitations">Invitations</Link></li>
          <li><Link href="/admin/templates">Templates</Link></li></ul>
      </nav>
      <form action={logout}><button type="submit" className="border p-2">Sign out</button></form>
    </main>
  );
}
