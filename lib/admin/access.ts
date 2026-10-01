import "server-only";
import { notFound } from "next/navigation.js";
import { isAdminSurface } from "../env/surface.ts";

// Deployment mode is not user authentication. Production needs an external gateway.
export function requireAdminSurface() {
  if (!isAdminSurface()) notFound();
}
