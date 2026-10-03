import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { createServiceClient } from "../supabase/service.ts";

export function publishedMediaIdentity(invitation: string, version: string, asset: string, role: string) {
  const hash = createHash("md5").update(`${version}:${asset}`).digest("hex");
  const hex = `${hash.slice(0,12)}8${hash.slice(13,16)}a${hash.slice(17)}`;
  const id = `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
  return { id, path: `published/invitations/${invitation}/versions/${version}/${id}/${role === "audio" ? "audio.mp3" : "image.webp"}` };
}

export async function promoteMedia(client: ReturnType<typeof createServiceClient>, actor: string, invitation: string, revision: string) {
  const { data, error } = await client.rpc("admin_invitation_media_sources", { actor, invitation, revision });
  if (error) throw new Error("Unable to resolve draft media");
  const sources = z.array(z.object({ id: z.uuid(), path: z.string(), checksum: z.string().regex(/^[a-f0-9]{64}$/), role: z.enum(["hero","gallery","audio"]) })).max(22).parse(data);
  for (const source of sources) {
    const expected = `draft/invitations/${invitation}/${source.id}/${source.role === "audio" ? "audio.mp3" : "image.webp"}`;
    if (source.path !== expected) throw new Error("Invalid draft media ownership");
    const { data: original, error: downloadError } = await client.storage.from("invitation-drafts").download(source.path);
    if (downloadError || !original) throw new Error("Draft media unavailable");
    const buffer = Buffer.from(await original.arrayBuffer());
    if (createHash("sha256").update(buffer).digest("hex") !== source.checksum) throw new Error("Draft media checksum mismatch");
    const { path } = publishedMediaIdentity(invitation, revision, source.id, source.role);
    const bucket = client.storage.from("invitation-published");
    const { error: uploadError } = await bucket.upload(path, buffer, { upsert: false, contentType: source.role === "audio" ? "audio/mpeg" : "image/webp", cacheControl: "31536000" });
    if (uploadError) {
      // A concurrent publish/retry may have staged the identical object. Never overwrite it.
      const { data: staged, error: stagedError } = await bucket.download(path);
      if (stagedError || !staged || createHash("sha256").update(Buffer.from(await staged.arrayBuffer())).digest("hex") !== source.checksum) throw new Error("Media promotion failed; invitation remains unchanged");
    }
  }
}
