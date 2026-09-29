import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "../supabase/server";
import { findApprovedAdmin } from "./profile";
import { resolveAdmin } from "./session";

// React cache deduplicates within this server render, never across requests/users.
export const requireAdmin = cache(async () => {
  const client = await createClient({ readOnly: true });
  const admin = await resolveAdmin(client.auth, findApprovedAdmin);
  if (!admin) redirect("/admin/login");
  return admin;
});
