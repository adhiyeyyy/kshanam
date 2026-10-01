import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireAdminSurface } from "@/lib/admin/access";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: ReactNode }) {
  requireAdminSurface();
  return children;
}
