import "server-only";

export function getSupabaseSecretKey(): string {
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!key) throw new Error("Missing SUPABASE_SECRET_KEY. Configure it before privileged server operations.");
  return key;
}
