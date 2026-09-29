import "server-only";

export type Admin = { id: string; displayName: string };
// Only the SDK result fields this authorization boundary consumes.
export type AuthApi = {
  getUser(): Promise<{ data: { user: { id: string } | null }; error: unknown }>;
  signInWithPassword(credentials: { email: string; password: string }): Promise<{ error: unknown }>;
  signOut(options: { scope: "local" }): Promise<{ error: unknown }>;
};
export type AdminLookup = (id: string) => Promise<Admin | null>;

export function approvedProfile(value: unknown, userId: string): Admin | null {
  if (!value || typeof value !== "object" || !("id" in value) || value.id !== userId
    || !("active" in value) || value.active !== true
    || !("role" in value) || value.role !== "admin"
    || !("display_name" in value) || typeof value.display_name !== "string") return null;
  return { id: userId, displayName: value.display_name };
}

export async function resolveAdmin(auth: Pick<AuthApi, "getUser">, lookup: AdminLookup): Promise<Admin | null> {
  try {
    // getUser contacts Supabase Auth; cookie contents and user metadata are not authority.
    const { data, error } = await auth.getUser();
    if (error || !data.user) return null;
    return await lookup(data.user.id);
  } catch {
    return null; // Network/configuration/profile failures never grant access.
  }
}

export async function terminateSession(auth: Pick<AuthApi, "signOut">): Promise<void> {
  const { error } = await auth.signOut({ scope: "local" });
  if (error) throw error;
}

export async function loginAdmin(auth: AuthApi, lookup: AdminLookup, email: string, password: string): Promise<boolean> {
  let approved = false;
  try {
    const { error } = await auth.signInWithPassword({ email, password });
    approved = !error && (await resolveAdmin(auth, lookup)) !== null;
    return approved;
  } catch {
    return false;
  } finally {
    if (!approved) {
      try { await terminateSession(auth); } catch { /* Caller clears local cookies. */ }
    }
  }
}

export function credentialsFrom(form: FormData): { email: string; password: string } | null {
  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || typeof password !== "string") return null;
  const normalizedEmail = email.trim();
  if (normalizedEmail.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    || password.length === 0 || password.length > 1024) return null;
  return { email: normalizedEmail, password };
}

export function isAuthCookie(name: string): boolean {
  return /^sb-.+-auth-token(?:\.\d+|-code-verifier(?:\.\d+)?|-user(?:\.\d+)?)?$/.test(name);
}
