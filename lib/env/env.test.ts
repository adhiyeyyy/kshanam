import assert from "node:assert/strict";
import { test } from "node:test";
import { getSupabaseEnvironment } from "./public.ts";
import { getSupabaseSecretKey } from "./server.ts";

test("Supabase configuration fails lazily with named errors and never reveals values", () => {
  const names = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"] as const;
  const previous = names.map((name) => process.env[name]);
  try {
    for (const name of names) delete process.env[name];
    assert.throws(getSupabaseEnvironment, /Missing NEXT_PUBLIC_SUPABASE_URL/);
    assert.throws(getSupabaseSecretKey, /Missing SUPABASE_SECRET_KEY/);
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
    assert.throws(getSupabaseEnvironment, /Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
    // Deliberately invalid configuration; no credential or client is created.
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = " ";
    assert.throws(getSupabaseEnvironment, /Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  } finally {
    names.forEach((name, index) => {
      const value = previous[index];
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    });
  }
});
