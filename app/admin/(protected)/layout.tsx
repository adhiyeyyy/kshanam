import type { ReactNode } from "react";
import { AdminShell } from "@/components/product/admin-shell";
import "@/components/product/product.css";

export default function StudioLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
