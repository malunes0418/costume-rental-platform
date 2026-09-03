# Costume-Aware Messenger — Design Spec

**Date:** 2026-09-03  
**Status:** Approved  
**Source:** Follow-up to the renter ↔ vendor messenger (thread identity, hybrid chrome, profiles, typing/presence)  
**Extends:** `docs/superpowers/specs/2026-08-31-renter-vendor-messenger-design.md`

This spec **does not silently replace** the 2026-08-31 messenger. It keeps HTTP + dock + inboxes + Socket.IO + poll fallback, and **calls out the thread-identity change** plus UX and realtime additions.

---

## Understanding Summary

- **What:** Chat is one thread per renter + vendor + **costume**. Costume pages, reservation “Message …” actions, the navbar popover, desktop dock, and full inboxes all open that costume-bound conversation. Legacy untagged or mixed-history threads stay readable as General.
- **Why:** One conversation per pair mixed every costume a renter asked about. Buyers and vendors need costume context in the thread (banner, picker, compact summary) without destroying existing history.
- **Who:** Same participants as 2026-08-31: logged-in renter side vs costume owner. Guests log in. Admins have no messenger. You cannot message yourself.
- **Success:** Opening chat from a costume or after a reservation costume picker lands in that costume’s thread; unambiguous historical tags are backfilled; mixed/untagged history remains General; navbar + dock + inbox stay coherent; typing and presence are live for participants only.

---

## Change from 2026-08-31 (called out)

| Topic | 2026-08-31 | This spec |
|-------|------------|-----------|
| Thread identity | One conversation per (`renter_user_id`, `vendor_user_id`) | One conversation per (`renter_user_id`, `vendor_user_id`, `costume_id`) |
| New General threads | Implicit (the only kind) | **Cannot be created.** Legacy `costume_id` NULL rows remain readable. |
| Message tags | Optional costume/reservation chip on a shared pair thread | Thread itself is costume-bound; tags still exist on messages for context cards in General |
| Typing / presence | Out of scope | In scope (ephemeral typing; multi-tab presence + `users.last_active_at`) |
| Navbar | Messages entry to inbox | Facebook-style icon + recent-conversations **popover** |
| Profiles | Not specified | Public vendor profile; minimal renter placeholder; counterpart-only renter activity |

Everything else from 2026-08-31 still applies unless this table or the decisions below say otherwise: send rules (trim, 2000 chars, invalid tag drop), unread last-read cursor, Socket.IO on the Express server, cookie JWT, no attachments, no admin inbox, no email/push in this product slice.

---

## Decisions

| Topic | Decision |
|-------|----------|
| Thread identity | **Unique per renter + vendor + costume.** Get-or-create on that triple. |
| New General | **Forbidden.** APIs must not insert a new row with `costume_id` NULL. |
| Legacy General | Rows with `costume_id` NULL stay listable and readable. Do not delete or split them. |
| Open costume chat | Must include a **valid costume owned by that vendor**. Otherwise reject (do not silently open General). |
| Compact costume summary | Conversation APIs return `{ id, name, primary_image, price_or_status, detail_url }`. Task 2 wires this DTO on open/inbox/get. |
| Reservation “Message …” | First show a **costume picker** (costumes on that reservation that this vendor owns), then open **that costume’s** thread. |
| History migration | **Not destructive.** Do not split conversations or create extra rows. |
| Backfill | If all **valid** `messages.costume_id` tags on a conversation resolve to **exactly one** costume, set `conversations.costume_id` to it. Mixed or untagged → leave NULL (General). |
| Reservation invent | Do **not** set `conversations.costume_id` from `reservation_id` unless the message already has a valid `costume_id` tag. |
| Hybrid chrome | Navbar message icon + recent-conversations popover; keep desktop floating dock; keep full inbox at `/messages` and `/vendor/messages`. |
| Mobile popover/list | Selection opens the **full-page inbox thread**, not a cramped dock window. |
| Desktop popover | Row click opens/restores the **dock window**. “See all messages” goes to the inbox. |
| Vendor nav | Keep the vendor sidebar **Messages** item. |
| Costume banner | Every costume-bound thread has a pinned, clickable banner (image, name, price/status) linking to `/costumes/[id]`. |
| Unavailable costume | Thread stays readable. Banner says Unavailable / disabled if there is no detail page (hidden/unavailable). |
| Avatars | Counterpart avatar in lists, headers, and incoming bubbles; initials fallback. |
| Open profile | Right-click avatar/name **and** a visible ⋯ menu: open **public** vendor or renter profile — **never** private dashboards. |
| Vendor profile | Real public vendor profile route. Vendor activity is public on that profile. |
| Renter profile | Minimal placeholder. Renter activity is visible **only** to authenticated conversation counterparts (including on the renter profile). |
| Typing | Ephemeral Socket.IO, participant-checked, throttled, auto-expires. **Never persisted.** |
| Presence | Multi-tab: any healthy socket = Active now. Last connection close persists `users.last_active_at`. |
| Activity copy | Conversation headers: exact relative activity (“Active now”, “Last active 12 minutes ago”). |
| PresenceService | In-memory registry behind a service boundary so it can move to Redis later. |
| Poll fallback | HTTP poll remains for **messages/unread** when the socket is down. Typing is not polled and not stored. |
| Privacy | Never expose email, payment data, private dashboard URLs, or renter presence to unrelated users. |

---

## Non-Goals (this product slice still)

- Email or push notifications when a message arrives
- Image/file attachments
- Admin moderation of threads
- Dispute threads (`dispute_messages`)
- Splitting legacy mixed threads into multiple costume conversations
- Creating new General (`costume_id` NULL) conversations
- Redis-backed presence in the first implementation (boundary only)
- Changing `sanitizeInternalNext` to allow `/vendor/...` `next` URLs

---

## Architecture

```
Navbar message icon
  └─ recent-conversations popover
        ├─ desktop row click → open/restore dock window
        ├─ mobile row click  → /messages or /vendor/messages?c=:id
        └─ See all messages  → full inbox

MessengerProvider (root layout)
  ├─ Socket.IO (messages, unread, typing, presence)
  ├─ HTTP poll fallback (messages + unread only)
  ├─ desktop dock windows (max 3 expanded; unchanged)
  └─ ConversationThread
        ├─ pinned costume banner (if costume_id set)
        ├─ counterpart header (avatar, relative activity, ⋯ profile)
        └─ bubbles + composer

Pages
  /messages                 renter inbox
  /vendor/messages          vendor inbox (sidebar Messages item kept)
  /vendors/[id]             public vendor profile (real)
  /users/[id]               renter profile (minimal placeholder)

Entry
  Costume detail            Message vendor → get-or-create (pair + costume)
  Reservation Message …     costume picker → that costume’s thread
  Inbox / popover / dock    select existing conversation
```

---

## Data model

### `conversations` (evolve)

| Column | Notes |
|--------|--------|
| `id` | PK |
| `renter_user_id` | FK users |
| `vendor_user_id` | FK users |
| `costume_id` | **Nullable** FK `costumes.id`, `ON UPDATE CASCADE`, `ON DELETE SET NULL`. NULL = legacy General. |
| `created_at` | |
| `updated_at` | Bump on new message (inbox sort). |

Pair unique `conversations_renter_vendor_unique` on `(renter_user_id, vendor_user_id)` **is dropped in Task 2** in the same change that switches `ConversationService.open()` to find-or-create on `(renter_user_id, vendor_user_id, costume_id)`. Task 1 only **adds** unique index `conversations_renter_vendor_costume_unique` on that triple; keeping the pair unique while inserting costume-bound rows would reject a second costume between the same pair.

MySQL unique indexes treat NULL as distinct, so the triple unique alone would allow multiple General (`costume_id` NULL) rows per pair. The pair unique was the race safety net while `open()` still `findOrCreate`d on renter+vendor with NULL `costume_id`. After Task 2, application code must not insert new NULL `costume_id` rows. Do **not** use a sentinel `0` costume_id. Down of the drop migration re-adds the pair unique best-effort (it may fail if duplicate pairs already exist).

### `users` (evolve)

| Column | Notes |
|--------|--------|
| `last_active_at` | Nullable timestamp (`DATE`/`DATETIME` in Sequelize). Set when the last healthy socket for that user disconnects. |

### `messages`

Unchanged shape: optional `costume_id` / `reservation_id` tags. Tags are **not** used to invent conversation identity on send. They remain useful for General-thread context cards on tagged historical messages.

### Backfill (migration only)

Pure decision (unit-tested, no live DB):

Given a conversation’s messages’ `costume_id` values (nullable numbers):

1. Collect **distinct non-null** `costume_id`s.
2. If **exactly one** distinct id appears (at least one tagged message, all tagged messages agree) → that id.
3. If **zero** tagged messages → `null` (General).
4. If **two or more** distinct ids → `null` (General — mixed history).

Not every message must be tagged when all non-null tags agree. Example: `[null, 5, 5]` → backfill `5`. `[5, 7]` → `null`. `[null, null]` → `null`.

Only **valid** tags count: the costume row must exist. Do not derive a costume from `reservation_id` unless the message already has a valid `costume_id`. Do not split rows; do not insert extra conversations.

**Down (Task 1):** drop the triple unique and the new columns. Do not re-add the pair unique (it was never removed in Task 1).

**Down (Task 2 drop):** re-add `conversations_renter_vendor_unique` best-effort.

---

## HTTP / DTO notes

Opening a costume chat requires a valid costume owned by that vendor. Task 2 wires these shapes on `open`, `listInbox`, and `getHeaderForUser` (HTTP `GET /api/conversations/:id`).

Compact costume summary on conversation payloads:

```ts
type ConversationCostumeSummary = {
  id: number;
  name: string;
  primary_image: string | null;
  price_or_status: string;
  detail_url: string | null; // `/costumes/${id}` when the listing is viewable; null if unavailable
};
```

General conversations omit the summary or send `costume: null`. Hidden/unavailable costumes still identify the thread; `detail_url` is null and the banner is disabled.

---

## Realtime

### Typing

- Socket event only (e.g. `typing`).
- Server checks the emitter is a participant.
- Client throttles; server/client auto-expire.
- Never written to MySQL or shown via HTTP poll.

### Presence

- `PresenceService` owns the in-memory socket registry (swap-ready for Redis).
- Any healthy socket for a user → **Active now**.
- When the last socket closes → persist `users.last_active_at`.
- Headers show relative activity from that state.
- Renter presence is **not** exposed to users who are not authenticated conversation counterparts.
- Vendor activity may appear on the public vendor profile.

### Poll

When the socket is down, poll messages and unread (~12s, visible tab) as in 2026-08-31. Do not poll typing.

---

## Privacy

Never expose:

- Email addresses
- Payment data
- Private dashboard URLs (`/vendor/...` management, `/admin/...`, checkout, payouts)
- Renter presence or renter activity to anyone who is not an authenticated counterpart on a shared conversation

Profile menus always target **public** vendor/renter profile routes.

---

## Visual notes

SnapCos tokens unchanged. Navbar popover is compact (Messenger-like) using existing coral/dark chrome. Costume banner is pinned at the top of the thread (dock and inbox). Initials avatar fallback uses the counterpart’s name. Unavailable banner is muted and not a link.

---

## Testing

**Backend Vitest (no live DB):** backfill helper cases (`[null, 5, 5]` → 5, `[5, 7]` → null, `[null, null]` → null); later tasks cover get-or-create uniqueness on the triple, reject new General, reject invalid costume, presence last-socket persist.

**Browser (later tasks):** costume Message vendor opens costume thread; reservation picker; General mixed history still listed; desktop popover → dock; mobile popover → inbox; banner link; ⋯ public profile; typing disappears; header “Active now” / last active.

---

## Implementation sequence

1. **Schema + spec + backfill helper** (this file’s data-model section).
2. **ConversationService open/list/send** unique on pair+costume; drop `conversations_renter_vendor_unique` in the same change; compact costume summary; no new General.
3. **UI:** picker, banner, popover, avatars, profile menus, hybrid dock/inbox behavior.
4. **Typing + PresenceService** + `last_active_at`.

Do not ship new costume-thread open behavior without the unique index. Do not persist typing.
