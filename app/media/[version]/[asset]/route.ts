import { bundledSoundtracks } from "@/templates/ivory-botanical/v3/soundtrack";
import { z } from "zod";
import { createHash } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdminSurface } from "@/lib/env/surface";

export const runtime = "nodejs";
const missing = () => new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });

export async function GET(request: Request, { params }: { params: Promise<{ version: string; asset: string }> }) {
  const { version, asset } = await params;
  if (!z.uuid().safeParse(version).success || !z.uuid().safeParse(asset).success) return missing();
  try {
    const client = createServiceClient();
    const { data, error } = await client.rpc("invitation_media_delivery", { revision: version, asset,
      actor: isAdminSurface() ? process.env.KSHANAM_ADMIN_ACTOR_ID ?? null : null });
    if (error || !data) return missing();
    const delivery = z.object({ bucket: z.enum(["invitation-drafts", "invitation-published"]), path: z.string(),
      mime: z.enum(["image/webp", "audio/mpeg"]), bytes: z.int().positive().max(12582912), checksum: z.string(), published: z.boolean() }).parse(data);
    // Authorization and the exact version projection remain authoritative. The bundled
    // soundtrack has identical bytes, so let static delivery stream its ranges immediately.
    const soundtrack = bundledSoundtracks.find((track) => delivery.mime === "audio/mpeg" && delivery.bytes === track.bytes && delivery.checksum === track.checksum);
    if (soundtrack) {
      return new Response(null, { status: 307, headers: { Location: soundtrack.url, "Cache-Control": "private, no-store" } });
    }
    const { data: blob, error: downloadError } = await client.storage.from(delivery.bucket).download(delivery.path);
    if (downloadError || !blob) return missing();
    // ponytail: bounded V1 objects are buffered; stream ranges if larger media is introduced.
    const buffer = Buffer.from(await blob.arrayBuffer());
    if (buffer.length !== delivery.bytes || createHash("sha256").update(buffer).digest("hex") !== delivery.checksum) return missing();
    const headers = new Headers({ "Content-Type": delivery.mime, "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes",
      "Cache-Control": delivery.published ? "public, max-age=3600, must-revalidate" : "private, no-store",
      "ETag": `"${delivery.checksum}"` });
    const range = request.headers.get("range");
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      const start = match?.[1] ? Number(match[1]) : match?.[2] ? Math.max(0, buffer.length - Number(match[2])) : -1;
      const end = match?.[1] && match[2] ? Math.min(Number(match[2]), buffer.length - 1) : buffer.length - 1;
      if (start < 0 || start >= buffer.length || end < start) {
        headers.set("Content-Range", `bytes */${buffer.length}`);
        return new Response(null, { status: 416, headers });
      }
      headers.set("Content-Range", `bytes ${start}-${end}/${buffer.length}`);
      headers.set("Content-Length", String(end - start + 1));
      return new Response(buffer.subarray(start, end + 1), { status: 206, headers });
    }
    headers.set("Content-Length", String(buffer.length));
    return new Response(buffer, { headers });
  } catch { return missing(); }
}
