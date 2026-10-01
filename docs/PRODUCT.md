# Kshanam product specification

Status: Product contract; draft authoring and private preview are implemented. This document owns product scope; technical contracts live in the other five documents.

## Definition and journeys

Kshanam is an operator-managed wedding invitation service: customers select an original design, staff create the invitation, and guests open a stable mobile-first URL.

| Actor | Journey |
|---|---|
| Customer | Homepage → catalog → full live demo → Enquire on WhatsApp with template name/ID → staff collect information and payment manually → receive invitation URL. |
| Admin | Private access gateway → invitation list → create → choose template → enter couple and event details → upload images/audio → configure supported sections → preview → publish → copy URL and send manually. |
| Guest | Open `/invite/[slug]` → read names/date/events → view gallery, countdown and locations → optionally enable music or submit RSVP. |

## Deployment surfaces

`kshanam.in` serves customers: homepage, templates, demos, future WhatsApp enquiries and published invitation URLs. A separate internal admin deployment/subdomain serves only our operators. No signup, customer authentication, in-app admin login or logout UI exists.

The admin deployment must not be exposed openly on the public internet at launch. Production requires Tailscale, Cloudflare Access or an equivalent private network/access gateway, including protection against direct origin bypass. The app itself shows no login screen. Public mode denies every `/admin` route.

## V1 scope

- Public catalog, original demos, template-specific WhatsApp enquiries, published invitation pages.
- Private internal admin software, invitation search/status list, structured editor, media management, draft preview, publish/unpublish and revision history.
- Optional sections with validated visibility/order; private RSVP inbox and bounded guest submissions.
- Three original designs eventually: Ivory Botanical, Heritage Courtyard, Midnight Editorial. Complete Ivory first.

Non-goals: customer CRM/contact storage or CRUD, payment records, customer accounts/editors, checkout or payment gateway, automated customer messaging, guest accounts, seating plans, marketplace, arbitrary page builder, native apps, microservices and analytics beyond basic operational needs.

Creating an invitation requires no customer record or contact fields. Lists identify invitations by couple/title and stable slug.

## Package assumptions—not customer promises

| Item | Working assumption / decision needed |
|---|---|
| Price | Approximately ₹1,000 per invitation from the initial brief; confirm inclusions, taxes and final price before publishing copy. |
| Deliverable | One wedding invitation, one stable URL, selected supported sections; staff-assisted setup and manual payment. |
| Revisions | Staff edit a draft; customer approval occurs manually. Included revision count, turnaround and cut-off remain TBD. |
| Hosting | Duration, expiry/renewal, deletion grace period and archive policy remain TBD; do not advertise lifetime access. |
| Media/RSVP | Upload limits, audio licensing responsibility, RSVP availability and retention require confirmation. |
| Audience | Target 1,000–2,000 guest visits per invitation; simultaneous traffic is not yet specified or guaranteed. |

## Lifecycle and revisions

`draft → published → unpublished → archived`. Expiry is optional and disabled until commercial policy is agreed. Deletion is a separate controlled retention process.

An invitation has one mutable working draft and zero or more immutable published revisions. Editing a published invitation changes only the draft. Preview is available only on the private admin surface. Publish validates and creates a snapshot, then switches the live pointer atomically; failed publication leaves the live version intact. Repeat publication keeps the slug unchanged. Unpublish removes public availability without deleting the draft or history. Republish and rollback are explicit, logged admin actions. Restoring history first creates a draft; it never silently overwrites live content.

WhatsApp handles customer communication, phone/email contacts, enquiries and payment discussions. Kshanam stores invitation-production data only; customer CRM and payment operations are deferred beyond V1. Historical database tables remain private and unused by the V1 workflow. RSVP data is private operational information, never a public guest list.

## First acceptance target

Admin creates an invitation → selects Ivory Botanical → enters names, date/time/timezone and venue → toggles supported sections → previews → publishes → opens a stable public URL. A later draft edit is invisible publicly until another publish. Marketing polish and other templates follow this complete slice.
