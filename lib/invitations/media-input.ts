import { z } from "zod";

export const placementSchema = z.strictObject({
  id: z.uuid(), role: z.enum(["hero", "gallery", "audio"]), order: z.int().min(0).max(20),
  alt: z.string().trim().max(300), caption: z.string().trim().max(300).nullable(), enabled: z.boolean(),
}).refine((p) => p.role === "audio" || p.alt.length > 0, "Images need alt text");
export const placementsSchema = z.array(placementSchema).max(22).superRefine((items, ctx) => {
  if (new Set(items.map((p) => p.id)).size !== items.length
    || ["hero", "audio"].some((role) => items.filter((p) => p.role === role).length > 1)
    || items.filter((p) => p.role === "gallery").length > 20
    || new Set(items.map((p) => `${p.role}:${p.order}`)).size !== items.length) {
    ctx.addIssue({ code: "custom", message: "Use one hero, one audio track, and up to 20 uniquely ordered gallery images" });
  }
});
export type MediaPlacement = z.infer<typeof placementSchema>;
export const sourceMediaSchema = placementSchema.safeExtend({
  kind: z.enum(["image", "audio"]), mime: z.enum(["image/webp", "audio/mpeg"]),
  width: z.int().positive().nullable(), height: z.int().positive().nullable(), bytes: z.int().positive(),
  url: z.string().regex(/^\/media\/[a-f0-9-]{36}\/[a-f0-9-]{36}$/),
}).superRefine((p, ctx) => {
  if (p.kind === "image" ? p.mime !== "image/webp" || !p.width || !p.height || p.role === "audio"
    : p.mime !== "audio/mpeg" || p.role !== "audio") ctx.addIssue({ code: "custom", message: "Invalid media type" });
});
export type SourceMedia = z.infer<typeof sourceMediaSchema>;
