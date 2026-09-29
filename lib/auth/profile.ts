import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnvironment } from "../env/public.ts";
import { getSupabaseSecretKey } from "../env/server.ts";
import { approvedProfile, type Admin } from "./session.ts";

export async function findApprovedAdmin(userId: string): Promise<Admin | null> {
  const { url } = getSupabaseEnvironment();
  // RLS stays closed to all browser clients. Never export this privileged client.
  const client = createClient(url, getSupabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  const { data, error } = await client.from("profiles")
    .select("id, display_name, role, active").eq("id", userId).maybeSingle();
  if (error) return null;
  // Minimal runtime-validated projection until full database types are generated.
  return approvedProfile(data as unknown, userId);
}
