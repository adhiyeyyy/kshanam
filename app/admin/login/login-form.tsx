"use client";

import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, { error: "" });
  return (
    <form action={action} aria-busy={pending}>
      <p><label htmlFor="email">Email</label><br />
        <input id="email" name="email" type="email" autoComplete="username" required maxLength={320} disabled={pending} className="border p-2" /></p>
      <p><label htmlFor="password">Password</label><br />
        <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={1024} disabled={pending} className="border p-2" /></p>
      <p role="status" aria-live="polite">{state.error}</p>
      <button type="submit" disabled={pending} className="border p-2 disabled:opacity-50">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
