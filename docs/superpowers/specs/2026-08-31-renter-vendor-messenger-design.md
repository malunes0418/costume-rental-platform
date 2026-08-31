# Renter ↔ Vendor Messenger — Design Spec

**Date:** 2026-08-31  
**Status:** Approved in brainstorming (pending user review of this file)  
**Source:** Brainstorming session (Facebook-style dock + inboxes + pre-booking inquiry)  
**Supersedes (UI):** `docs/superpowers/specs/2026-08-31-reservation-thread-ui-design.md` for where chat lives. Reservation-scoped compact threads and `/reservations/[id]/messages` / `/vendor/reservations/[id]/messages` are removed in favor of this product.

This is **one product**, implemented in sequence (HTTP + UI → unread → Socket.IO). It is not three unrelated apps.

---

## Understanding Summary

- **What:** Logged-in buyers can message a vendor from a costume page before they book. Chat is one thread per renter + vendor. Both sides get a Messages inbox and a Facebook-style dock they can minimize while browsing. A message may be tagged with a costume or reservation; bookings stay on reservation pages.
- **Why:** Reservation-only chat hid conversations inside bookings, blocked pre-sale questions, and had no inbox. Vendors need a Messages surface, not a thread buried in the reservation dialog.
- **Who:** The renter side of a conversation is the logged-in user who opened chat (customer or a vendor browsing someone else’s listing). The vendor side is the costume owner’s user id. Guests must log in. Admins have no messenger. You cannot message yourself.
- **Success:** From a costume page, a buyer logs in, opens a dock thread, sends a tagged inquiry; the vendor sees it live in `/vendor/messages` and the dock; unread clears when the thread is open; a booking “Message vendor/renter” button opens the **same** conversation; old reservation message URLs land in that inbox thread.

---

## Decisions

| Topic | Decision |
|-------|----------|
| Thread identity | **One conversation per (`renter_user_id`, `vendor_user_id`)**. Get-or-create. |
| Reservation identity | Bookings stay on reservation pages. Optional **tag** on a message (`costume_id`, `reservation_id`), not a separate inbox. |
| Pre-booking | Costume detail **Message vendor** creates/opens the conversation with no reservation required. |
| Renter surfaces | Dock + `/messages` inbox (sidebar + thread). |
| Vendor surfaces | Dock + `/vendor/messages` inbox as a **Messages** nav item (not nested under Reservations). |
| Booking pages | **Shortcut only:** “Message vendor” / “Message renter” opens the dock. No inline transcript. |
| Removed | Compact `ReservationThread` embeds; `/reservations/[id]/messages`; `/vendor/reservations/[id]/messages`. Redirect those URLs into the inbox. |
| Dock | Root layout provider. Survives navigation. Up to **3** expanded windows; rest are minimized pills. Minimize keeps the thread; close dismisses the popup only. |
| Unread | Per-participant last-read cursor. Badges on dock pills, inbox rows, and nav. |
| Live | **Socket.IO** on the existing Express server, cookie JWT. Poll **~12s** only while the socket is down. |
| Transport | HTTP for list, get-or-create, history, send, mark read. Socket pushes `message:new` and unread. |
| Send | Trimmed text, **2000** chars, optimistic bubble. No attachments. |
| Composer tag | Opening from costume/booking pre-fills a chip on the **next** send; user can clear it. Inbox composer has no forced tag. |
| Invalid tag | Drop the tag and still send the text. Do not fail the message. |
| Old `messages` rows | Migrate onto conversations (nullable `reservation_id`, required `conversation_id`). |
| Old reservation message HTTP | Keep `GET/POST /api/reservations/:id/messages` (and vendor aliases) as **thin adapters** onto the booking’s renter↔vendor conversation. Web UI does not call them. |
| Notifications | In-app unread only. No email/push, no `messages_email` / `messages_push` in this spec. |
| Typing / presence | Out of scope. |
| Admin inbox | Out of scope. |
| Web tests | No new frontend test runner. Vitest on backend units. Browser checklist with MySQL. |

---

## Non-Goals

- Email or push notifications when a message arrives
- Typing indicators, read receipts (beyond last-read unread), presence
- Image/file attachments
- Admin moderation UI
- Dispute threads (`dispute_messages`)
- Changing `sanitizeInternalNext` to allow `/vendor/...` `next` URLs
- Adding a web test runner
- Multi-vendor group chats
- Vendor cold-outreach to a customer with no costume click and no shared booking (empty inbox stays empty until a renter inquires or the vendor uses **Message renter** on a booking)

---

## Architecture

```
MessengerProvider (root layout)
  ├─ Socket.IO client (API origin, cookie creds) + poll fallback
  ├─ open/minimize/close dock windows (max 3 expanded)
  └─ ConversationThread (bubbles + composer)

Pages
  /messages                 renter inbox (sidebar + thread)
  /vendor/messages          vendor inbox (sidebar + thread)

Entry
  Costume detail            Message vendor → get-or-create + open dock
  Renter booking card       Message vendor → same
  Vendor reservation UI     Message renter → same
  Inbox row                 select thread; dock optional

HTTP  /api/conversations*
Socket  user:{userId}  ← message:new, unread
```

**Realtime later vs this spec:** Socket.IO is **in** this spec. Poll is fallback, not the primary path.

---

## Data model

### `conversations`

| Column | Notes |
|--------|--------|
| `id` | PK |
| `renter_user_id` | FK users. The person on the buyer side of the thread. |
| `vendor_user_id` | FK users. Costume owner / shop account. |
| `created_at` | |
| `updated_at` | Bump on new message (inbox sort). |

**Unique** `(renter_user_id, vendor_user_id)`.

The same two people never get a second conversation. A vendor browsing another shop is the **renter** of that conversation.

### `conversation_reads`

| Column | Notes |
|--------|--------|
| `conversation_id` | |
| `user_id` | Participant |
| `last_read_message_id` | Nullable = never read. Unread = messages with `id > last_read_message_id` and `sender_id !== user_id`. |

**PK** `(conversation_id, user_id)`.

### `messages` (evolve existing table)

| Column | Notes |
|--------|--------|
| `id` | PK |
| `conversation_id` | Required after migration |
| `sender_id` | |
| `content` | TEXT |
| `costume_id` | Nullable tag |
| `reservation_id` | Nullable tag (was required) |
| `created_at` | |

Indexes: `(conversation_id, created_at)`, `(reservation_id)` for migration/debug.

### Migration

1. For each existing message, resolve reservation → renter (`reservation.user_id`) and vendor (costume owner on the reservation). Get-or-create conversation. Set `conversation_id`. Leave `reservation_id` as the tag.
2. Then make `conversation_id` NOT NULL and `reservation_id` nullable.

Seed data after migrate should still show historical booking chats inside the renter↔vendor thread.

---

## HTTP API

All routes: `authMiddleware`. Participant-only.

| Method | Path | Behavior |
|--------|------|----------|
| `POST` | `/api/conversations` | Discriminated body (below). Get-or-create. Optional ids are **open context** for the composer chip, not stored on the conversation row. |
| `GET` | `/api/conversations` | Inbox: conversations where user is renter or vendor. Each row: counterpart, last message preview, `unread_count`, `updated_at`. Sort `updated_at DESC`. |
| `GET` | `/api/conversations/:id` | Header payload: counterpart name, ids, unread. 403 if not a participant. |
| `GET` | `/api/conversations/:id/messages` | Chronological list. |
| `POST` | `/api/conversations/:id/messages` | `{ content, costume_id?, reservation_id? }`. Trim, max 2000. Validate tags (see below). Create message, bump `updated_at`, emit socket. |
| `POST` | `/api/conversations/:id/read` | Set this user’s last-read to the latest message id. Emit unread 0 to that user. |

**Vendor opening from a booking:** the vendor is `req.user.id` and must be `vendor_user_id`. Get-or-create still uses the **renter** as `renter_user_id` (the booking’s customer). Add `POST /api/conversations/with-renter` `{ renter_user_id, reservation_id? }` for that case **or** a single `POST /api/conversations` that accepts either `vendor_user_id` (caller is renter) or `renter_user_id` (caller is vendor). **Pick one endpoint with a discriminated body:**

```ts
type OpenConversationRequest =
  | { as: "renter"; vendor_user_id: number; costume_id?: number; reservation_id?: number }
  | { as: "vendor"; renter_user_id: number; reservation_id?: number };
```

Caller must match `as`. Vendor cannot open `as: "renter"` against themselves.

**Tag validation:**

- `costume_id`: costume exists and `owner` is the conversation’s `vendor_user_id`. Else drop tag.
- `reservation_id`: reservation exists, `user_id` is the conversation renter, and a costume on it is owned by the conversation vendor. Else drop tag.

**Adapters:** `GET/POST /api/reservations/:id/messages` and vendor aliases resolve the conversation for that reservation’s two parties, list/send with `reservation_id` tag. Web UI uses `/api/conversations*` only.

---

## Socket.IO

- Attach to the same HTTP server as Express (`apps/backend`).
- Auth: same JWT cookie as REST. Reject the handshake if missing/invalid.
- On connect: join `user:{userId}`.
- On `POST` message: emit `message:new` `{ conversation_id, message }` to both `user:{renter}` and `user:{vendor}`. Emit `unread` `{ conversation_id, unread_count }` to the **recipient** only.
- On mark read: emit `unread` `{ conversation_id, unread_count: 0 }` to that user.
- CORS: allow the web origin (`http://localhost:3000` in dev) with credentials.
- Client: connect to `NEXT_PUBLIC_API_URL`. If disconnected, poll inbox + open thread every 12s while `document.visibilityState === "visible"`. Stop polling when the socket is connected.

No typing events.

---

## Units (web)

### `MessengerProvider`

**Does:** Session-wide messenger state: socket, inbox snapshot (for badges), open dock windows, minimize/close.

**Use:** Wrap next to `AuthProvider` in root layout. No-op when logged out (disconnect socket, clear docks).

**Depends on:** conversation client, `useAuth`.

**Dock rules:** At most 3 expanded. Opening a 4th expands it and minimizes the oldest expanded. Close removes from dock; conversation remains in the inbox.

### `ConversationThread`

**Does:** Bubbles + composer + optional tag chip. Reuse visual language from `ReservationThread` (mine right/coral, theirs left/muted, `role="log"`).

**Does not:** Own the inbox sidebar or socket.

Replace compact/full reservation pages with this in the dock and in the inbox main pane.

### Inbox pages

Shared layout: sidebar list + thread pane. Empty sidebar copy differs (renter: browse costumes; vendor: wait for inquiries). Query `?c=:id` selects a conversation; `?reservation=:id` resolves via get-or-create/open then selects.

- Renter: `apps/web/src/app/messages/page.tsx`. Logged out → `/login?next=/messages`. Add navbar Messages.
- Vendor: `apps/web/src/app/vendor/messages/page.tsx`. Vendor layout auth (login without `next`). Add **Messages** to vendor nav (with Reservations / Inventory).

### Entry buttons

- Costume detail: **Message vendor** if logged-in user is not the owner. Logged out: same button → login with `next` back to the costume, then open dock.
- `ActiveReservationCard`: remove compact thread; **Message vendor** opens dock with reservation tag (including CART — still the same vendor thread).
- Vendor reservation dialog: remove compact thread; **Message renter** opens dock with reservation tag.

### Redirects

- `/reservations/[id]/messages` → `/messages?reservation=[id]`
- `/vendor/reservations/[id]/messages` → `/vendor/messages?reservation=[id]`

---

## Data flow

1. **Message vendor (costume):** `POST /api/conversations` `{ as: "renter", vendor_user_id, costume_id }` → open dock with costume chip.
2. **Send:** optimistic row → POST messages → persist → socket `message:new` → counterpart dock/inbox append; their unread++.
3. **Open thread** (expanded dock or selected inbox row): POST read → unread 0.
4. **Booking shortcut:** same get-or-create with `reservation_id` context.
5. **Inbox load:** GET conversations. Socket updates preview/unread in place.

No React Query unless already introduced elsewhere (it is not). Provider state is the cache.

---

## Error handling

| Case | Behavior |
|------|----------|
| REST 401 | Redirect login with `next` on pages. Dock: close and disconnect until login. |
| Socket auth fail | Disconnect; do not spin. Poll does not run while logged out. |
| 403 / not participant | Inbox: “Conversation unavailable.” Dock: close that window. |
| Own listing | No Message vendor. |
| Send failure | Remove optimistic row, restore composer text, inline error + toast. |
| Load failure | Retry control. Do not toast initial inbox load. |
| Poll/socket error with data already shown | Silent; keep list. |
| Empty inbox | Dedicated empty state, not an error. |
| Bad tag | Send without tag. |
| Cannot message self | 400 on open. |

---

## Visual notes

SnapCos tokens: Host Grotesk on inbox titles, coral send, `rounded-xl` bubbles. Dock chrome may use a compact dark/coral header (Messenger-like) but **no new brand colors**. Inbox is a first-class vendor/renter page, not a modal. Dock z-index above cart drawer when both exist (chat must remain clickable; if the cart overlay currently blocks the page, dock still sits in the layout portal and must not be trapped under the cart).

---

## Testing

**Backend Vitest (no live DB):** get-or-create uniqueness; self-message rejected; non-participant 403; tag drop vs keep; unread increment/clear; migration mapping reservation → conversation.

**Socket unit:** handshake without JWT rejected; participant receives `message:new` on the user room (mock adapter).

**Browser (MySQL up):**

1. Logged-out costume Message vendor → login → dock opens, send tagged inquiry.
2. Vendor `/vendor/messages` shows it; live receive without refresh when socket is up.
3. Minimize dock, navigate marketplace, thread still there.
4. Booking Message vendor/renter opens the **same** conversation.
5. Unread badge on nav/inbox; clears when thread is open.
6. Own costume: no Message vendor.
7. Empty inbox copy.
8. Old `/reservations/:id/messages` redirects into `/messages?reservation=`.
9. Kill socket (dev): poll still delivers within ~12s.

---

## Implementation sequence (one plan, three layers)

1. **Data + HTTP + migration** (conversations, reads, message columns, adapters).
2. **UI:** provider, thread, both inboxes, costume/booking buttons, redirects; poll-only is acceptable until layer 3.
3. **Unread + Socket.IO** + poll fallback.

Do not ship the dock without get-or-create. Do not ship Socket.IO without HTTP send working.

---

## Follow-ups (not this spec)

- Email/push using existing `messages_email` / `messages_push` prefs
- Typing / presence
- Attachments
- Admin view of threads
