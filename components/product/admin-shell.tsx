"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "./brand";

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // Private preview owns its own toolbar; the invitation never contains studio controls.
  if (pathname.endsWith("/preview")) return <div className="product-ui preview-workspace">{children}</div>;
  return <div className="studio product-ui">
    <a className="skip-link" href="#studio-main">Skip to content</a>
    <aside className="studio-sidebar">
      <Wordmark href="/admin" studio />
      <p className="studio-nav-label">Workspace</p>
      <nav aria-label="Studio navigation" className="studio-nav">
        <Link href="/admin/invitations" aria-current={pathname.startsWith("/admin/invitations") ? "page" : undefined}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" /><path d="m4 6 8 7 8-7" stroke="currentColor" strokeWidth="1.5" /></svg>Invitations</Link>
        <Link href="/admin/templates" aria-current={pathname.startsWith("/admin/templates") ? "page" : undefined}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" /><rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" /><rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" /><rect x="14" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" /></svg>Templates</Link>
      </nav>
      <p className="studio-sidebar-note"><span>Made with care.</span>Internal invitation workspace.</p>
    </aside>
    <div className="studio-content"><header className="studio-topbar"><span>Wedding invitation studio</span><span className="ui-badge">Internal workspace</span></header>{children}</div>
  </div>;
}
