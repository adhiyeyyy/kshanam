import "server-only";
import { promoteMedia } from "./media.ts";
import { z } from "zod";
import { requireAdminSurface } from "../admin/access.ts";
import { createServiceClient } from "../supabase/service.ts";
import { validateDraft } from "./authoring.ts";
import { draftToForm, draftToRenderModel, storedDraftSchema, renderSourceSchema } from "./mapping.ts";

export class DraftServiceError extends Error {
  readonly code?: string;
  constructor(message: string, code?: string) { super(message); this.code = code; }
}
export function adminActor() {
  requireAdminSurface();
  const actor = z.uuid().safeParse(process.env.KSHANAM_ADMIN_ACTOR_ID);
  if (!actor.success) throw new DraftServiceError("Configure KSHANAM_ADMIN_ACTOR_ID with an active admin profile UUID before using drafts.");
  return actor.data;
}
export function checkError(error: { code: string } | null, operation = "saving") {
  if (!error) return;
  const messages: Record<string, string> = {
    "23505": "This slug is already in use. Choose another slug.",
    "40001": `This invitation was updated elsewhere. Reload the latest version before ${operation} again. Keep a copy of your unsaved changes.`,
    "PT409": `This invitation was updated elsewhere. Reload the latest version before ${operation} again. Keep a copy of your unsaved changes.`,
    "P0002": "An editable draft is not available.",
    "22023": "This draft contains unsupported content or invalid settings.",
    "42501": "Admin access is required.",
  };
  throw new DraftServiceError(messages[error.code] ?? "Unable to access drafts. Check the database configuration and try again.", error.code);
}

const listSchema = z.array(z.object({ id: z.uuid(), slug: z.string(), title: z.string(),
  lifecycle_state: z.enum(["draft", "published", "unpublished", "archived"]), updated_at: z.string(),
  draft_version_id: z.uuid().nullable(), published_version_id: z.uuid().nullable(),
  template_id: z.string().nullable(), template_version: z.number().nullable() }));
export async function listDrafts(page = 0) {
  const actor = adminActor();
  z.int().min(0).max(100000).parse(page);
  const { data, error } = await createServiceClient().rpc("admin_invitation_list", { actor, page });
  checkError(error);
  return listSchema.parse(data);
}
async function getStoredDraft(id: string) {
  const actor = adminActor();
  if (!z.uuid().safeParse(id).success) return null;
  const { data, error } = await createServiceClient().rpc("admin_invitation_draft", { actor, invitation: id });
  checkError(error);
  return data;
}
export async function getDraft(id: string) {
  const data = await getStoredDraft(id);
  return data === null ? null : draftToForm(data);
}
export async function getDraftPreview(id: string) {
  const data = await getStoredDraft(id);
  if (data === null) return null;
  const draft = storedDraftSchema.parse(data);
  return { data: draftToRenderModel(draft), template: { id: draft.templateId, version: draft.templateVersion } };
}
export async function saveDraft(input: unknown, id: string | null, counter: unknown) {
  const actor = adminActor();
  const invitation = z.uuid().nullable().parse(id);
  const expected = invitation ? z.int().nonnegative().parse(counter) : null;
  const payload = validateDraft(input);
  const { data, error } = await createServiceClient().rpc("admin_save_invitation_draft_http", {
    actor, invitation, expected_counter: expected, payload,
  });
  checkError(error);
  return z.uuid().parse(data);
}

export async function publishDraft(id: string, versionId: string, counter: number) {
  const actor = adminActor();
  const invitation = z.uuid().parse(id);
  const expectedVersion = z.uuid().parse(versionId);
  const expectedCounter = z.int().nonnegative().parse(counter);
  const transport = createServiceClient();
  const { data: stored, error: readError } = await transport.rpc("admin_invitation_draft", { actor, invitation });
  checkError(readError);
  if (stored === null) throw new DraftServiceError("An editable draft is not available.", "P0002");
  const draft = storedDraftSchema.parse(stored);
  // Replays reach the atomic RPC's idempotency check without validating a newer draft.
  let source = null;
  if (draft.draftVersionId === expectedVersion && draft.editCounter === expectedCounter) {
    validateDraft(draftToForm(draft).input);
    source = renderSourceSchema.parse(draft);
    draftToRenderModel(source);
    if (source.media?.length) await promoteMedia(transport, actor, invitation, expectedVersion);
  }
  const { data, error } = await transport.rpc("admin_publish_invitation", {
    actor, invitation, expected_version: expectedVersion, expected_counter: expectedCounter, validated_source: source,
  });
  checkError(error, "publishing");
  return z.object({ versionId: z.uuid(), slug: z.string(), publishedAt: z.string() }).parse(data);
}
