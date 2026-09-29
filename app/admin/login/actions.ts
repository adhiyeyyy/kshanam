"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { findApprovedAdmin } from "@/lib/auth/profile";
import { credentialsFrom, isAuthCookie, loginAdmin, terminateSession } from "@/lib/auth/session";

async function clearCookies() {
  const store = await cookies();
  for (const { name } of store.getAll()) {
    if (isAuthCookie(name)) store.set(name, "", { path: "/", maxAge: 0 });
  }
}

export async function login(_previous: { error: string }, formData: FormData) {
  const credentials = credentialsFrom(formData);
  if (!credentials) return { error: "Enter a valid email and password (maximum 1,024 characters)." };
  let approved = false;
  try {
    const client = await createClient();
    approved = await loginAdmin(client.auth, findApprovedAdmin, credentials.email, credentials.password);
  } catch { /* Configuration/provider failures use the same generic result. */ }
  if (!approved) {
    await clearCookies();
    return { error: "Unable to sign in. Check your details or contact the administrator." };
  }
  redirect("/admin");
}

export async function logout() {
  try {
    const client = await createClient();
    await terminateSession(client.auth);
  } catch { /* Local logout still completes if Supabase is unavailable. */ }
  finally { await clearCookies(); }
  redirect("/admin/login");
}
