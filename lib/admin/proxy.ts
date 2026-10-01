import "server-only";
import { NextResponse, type NextRequest } from "next/server.js";
import { isAdminSurface } from "../env/surface.ts";

export function protectAdminRequest(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path !== "/admin" && !path.startsWith("/admin/")) return NextResponse.next();
  const response = isAdminSurface() ? NextResponse.next() : new NextResponse(null, { status: 404 });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
