import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnvironment } from "../env/public.ts";
import { getSupabaseSecretKey } from "../env/server.ts";
import type { DraftDatabase } from "../../types/draft-database.generated.ts";

export function createServiceClient() {
  const { url } = getSupabaseEnvironment();
  return createClient<DraftDatabase>(url, getSupabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}
