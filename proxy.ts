import type { NextRequest } from "next/server";
import { protectAdminRequest } from "@/lib/auth/proxy";

export function proxy(request: NextRequest) {
  return protectAdminRequest(request);
}

export const config = { matcher: ["/admin/:path*"] };
