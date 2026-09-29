import "server-only";
import { createServerClient, type CookieMethodsServer, type SetAllCookies } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server.js";
import { getSupabaseEnvironment } from "../env/public.ts";
import { findApprovedAdmin } from "./profile.ts";
import { isAuthCookie, resolveAdmin, terminateSession, type AuthApi, type AdminLookup } from "./session.ts";

function createAuth(cookies: CookieMethodsServer): AuthApi {
  const { url, publishableKey } = getSupabaseEnvironment();
  return createServerClient(url, publishableKey, {
    cookies,
    cookieOptions: { secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  }).auth;
}

// Injectable official-client boundary keeps focused tests independent of an Auth server.
export async function protectAdminRequest(
  request: NextRequest,
  dependencies: { createAuth: typeof createAuth; lookup: AdminLookup } = { createAuth, lookup: findApprovedAdmin },
) {
  const pathname = request.nextUrl.pathname.replace(/\/$/, "");
  if (pathname !== "/admin" && !pathname.startsWith("/admin/")) return NextResponse.next();
  const pendingCookies = new Map<string, Parameters<SetAllCookies>[0][number]>();
  const authHeaders: Record<string, string> = {};
  let allowed = pathname === "/admin/login";
  if (!allowed) {
    let auth: AuthApi | undefined;
    try {
      auth = dependencies.createAuth({
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          for (const cookie of cookiesToSet) {
            request.cookies.set(cookie.name, cookie.value);
            pendingCookies.set(cookie.name, cookie);
          }
          Object.assign(authHeaders, headers);
        },
      });
      allowed = (await resolveAdmin(auth, dependencies.lookup)) !== null;
    } catch { /* Missing configuration also fails closed. */ }
    if (!allowed) {
      try { if (auth) await terminateSession(auth); } catch { /* Clear local cookies below. */ }
      for (const { name } of request.cookies.getAll()) {
        if (isAuthCookie(name)) pendingCookies.set(name, { name, value: "", options: { path: "/", maxAge: 0 } });
      }
    }
  }
  // Never consume client-supplied return URLs. Drop query parameters on denial.
  const response = allowed ? NextResponse.next({ request })
    : NextResponse.redirect(new URL("/admin/login", request.url), 303);
  for (const { name, value, options } of pendingCookies.values()) response.cookies.set(name, value, options);
  for (const [name, value] of Object.entries(authHeaders)) response.headers.set(name, value);
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}
