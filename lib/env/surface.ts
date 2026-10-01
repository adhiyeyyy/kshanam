import "server-only";

// Missing or unrecognized configuration always selects the public surface.
export function isAdminSurface() {
  return process.env.KSHANAM_SURFACE === "admin";
}
