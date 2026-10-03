"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireAdminSurface } from "../../../../lib/admin/access.ts";
import { adminActor, checkError, getDraft, DraftServiceError } from "../../../../lib/invitations/drafts.ts";
import { placementsSchema } from "../../../../lib/invitations/media-input.ts";
import { processMedia, MediaValidationError } from "../../../../lib/invitations/media-processing.ts";
import { createServiceClient } from "../../../../lib/supabase/service.ts";

export async function saveMedia(invitation: string, revision: string, counter: number, form: FormData) {
  requireAdminSurface();
  const actor = adminActor();
  z.uuid().parse(invitation); z.uuid().parse(revision); z.int().nonnegative().parse(counter);
  const client = createServiceClient();
  try {
    const draft = await getDraft(invitation);
    if (!draft || draft.draftVersionId !== revision || draft.editCounter !== counter) throw new DraftServiceError("Draft changed; reload before saving media");
    const placements = placementsSchema.parse(JSON.parse(String(form.get("placements"))));
    const file = form.get("file");
    let newAsset = null;
    if (file instanceof File && file.size) {
      const role = z.enum(["hero", "gallery", "audio"]).parse(form.get("role"));
      const processed = await processMedia(file, role === "audio" ? "audio" : "image");
      const id = randomUUID();
      const updated = placementsSchema.parse([...placements.filter((p) => role === "gallery" || p.role !== role),
        { id, role, order: role === "gallery" ? placements.filter((p) => p.role === "gallery").length : 0,
          alt: role === "audio" ? "" : z.string().trim().min(1).max(300).parse(form.get("alt")), caption: null, enabled: true }]);
      placements.splice(0, placements.length, ...updated);
      const path = `draft/invitations/${invitation}/${id}/${role === "audio" ? "audio.mp3" : "image.webp"}`;
      const { buffer, ...metadata } = processed;
      const { error } = await client.storage.from("invitation-drafts").upload(path, buffer, { contentType: metadata.mime, upsert: false });
      if (error) throw new DraftServiceError("Media upload failed. Try again.");
      newAsset = { id, path, ...metadata };
    }
    const { error } = await client.rpc("admin_save_invitation_media", { actor, invitation, expected_version: revision,
      expected_counter: counter, placements, new_asset: newAsset });
    checkError(error, "saving media");
    return { draft: await getDraft(invitation), error: "" };
  } catch (error) {
    // A lost RPC response may follow a committed save. Keep private orphans rather than risk deleting referenced media.
    return { draft: null, error: error instanceof z.ZodError ? "Use valid media metadata; images need alt text (max 300 characters)." : error instanceof MediaValidationError || error instanceof DraftServiceError ? error.message : "Unable to save media. Reload to check saved changes before retrying." };
  }
}
