# Kshanam product UI contract

This visual pass preserves the workflows in `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, and `docs/TEMPLATE_SYSTEM.md`. Database, actor, Storage, publishing, and RLS contracts remain authoritative.

## Canonical UI Map

| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
|---|---|---|---|---|
| Select/Listbox | Native select with ui-input | This contract and DESIGN.md | Platform-owned popup | Browser keyboard and open popup |
| Date | Native date/time input with ui-input | Existing saved-data contract | Platform-owned locale/popup | Browser input and responsive review |
| Form | DraftForm and MediaEditor | Existing actions and schemas | Create / edit / media | Existing save/media tests and browser flow |
| Scrollbar | product.css document baseline | DESIGN.md | Forced-colors fallback | Computed style and browser |
| Toast | Persistent ui-notice / inline status | Existing action state | Success / error / conflict | Existing save tests and browser flow |
| CRUD | Existing invitation routes and server actions | docs/PRODUCT.md and lib/invitations/drafts.ts | Create then edit / stay on edit | Existing app and SQL suites |

## Flow ledger

| Operation | Trigger | Pending | Success | Failure | Source |
|---|---|---|---|---|---|
| Create/edit | Save draft | Existing useActionState lock | Editor with saved status | Retain input; inline error; conflict reload | Existing saveInvitation and docs/PRODUCT.md |
| Media | Upload media / Save media changes | Existing one-operation lock | Refresh saved draft | Existing partial-save/conflict recovery | Existing MediaEditor and media-actions.ts |
| Preview | Preview saved draft | Only enabled for saved state | Private preview | Return to editor with explanation | Existing preview contract |
| Publish | Publish saved draft | Existing lock/idempotency | Editor with live URL | Existing safe error/conflict | Existing publishInvitation and publishing RPC |

## Behavior and scope

Native select/date/time popups are intentionally accepted; do not add a custom library. DraftForm uses noValidate with client validity checks and inline highlighted fields, while existing server schema remains authoritative. Publish keeps formNoValidate. Required/read-only fields and the saved-draft gate remain unchanged. Reversible gallery/hero removal remains a local edit until Save media changes, without a new confirmation flow.

Lists use existing server pagination and order, with a single bounded read-only event-date projection for returned version IDs. No search, sort, bulk action, settings API, or data mutation was added. The public collection shows only Ivory Botanical. Disabled enquiry buttons explain availability; public examples use fictional fixture data and never customer media.

Route titles identify each screen. Public mode conceals private routes with 404, including private canvas previews; retain this established permission policy rather than replacing it with 403. Error screens keep safe navigation. Only the private preview toolbar contains desktop/mobile controls; the iframe canvas contains the invitation renderer alone.

Keyboard access uses native semantics, visible outlines, activated labels, and a skip link. Mobile actions stay in normal flow, never a fixed bottom overlay. Errors/status remain text and live regions. Font loading is immediate through native font stacks. Reduced motion and forced colors retain usable controls. No new offline queue, autosave, confirmation, auth, publish, or unsaved-navigation behavior is introduced by this styling pass.
