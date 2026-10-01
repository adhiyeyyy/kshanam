import type { NextRequest } from "next/server";
import { protectAdminRequest } from "@/lib/admin/proxy";

export function proxy(request: NextRequest) {
  return protectAdminRequest(request);
}

export const config = { matcher: ["/admin/:path*"] };
