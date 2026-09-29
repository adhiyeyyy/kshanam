import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Login remains public. Proxy covers /admin/*; the protected group also verifies access.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
