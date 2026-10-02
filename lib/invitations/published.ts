import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache.js";
import { z } from "zod";
import { getSupabaseEnvironment } from "../env/public.ts";
import { createServiceClient } from "../supabase/service.ts";
import { slugSchema } from "./authoring.ts";
import { draftToRenderModel, renderSourceSchema } from "./mapping.ts";

const publishedProjection = unstable_cache(async (_project: string, versionId: string) => {
  const { data, error } = await createServiceClient().rpc("invitation_published_source", { revision: versionId });
  if (error || data === null) throw new Error("Published invitation unavailable");
  const source = renderSourceSchema.parse(data);
  return { data: draftToRenderModel(source), template: { id: source.templateId, version: source.templateVersion } };
}, ["invitation-published-v1"], { revalidate: 86400 });

// Dynamic root/pointer read prevents stale publication across separate deployments.
// React cache deduplicates the metadata/page read only within the current request.
export const getPublishedInvitation = cache(async (slug: string) => {
  if (!slugSchema.safeParse(slug).success) return null;
  try {
    const { data, error } = await createServiceClient().rpc("invitation_public_pointer", { invitation_slug: slug });
    if (error || data === null) return null;
    const versionId = z.uuid().parse(data);
    return await publishedProjection(getSupabaseEnvironment().url, versionId);
  } catch {
    // Fail closed on unavailable configuration, database, data or exact template pin.
    return null;
  }
});
