# Reservation Thread UI — Design Spec

**Date:** 2026-08-31  
**Status:** Approved (pending user review of this file)  
**Source:** Brainstorming session (hybrid compact + dedicated thread)

This is **sub-project 1** of reservation messaging. Later slices (not this spec): inbox + unread, notifications, realtime.

---

## Understanding Summary

- **What:** Renters and vendors can read and send text messages on a reservation from the booking surface and from a dedicated chat page.
- **Why:** The messaging API and client helpers already exist; there is no UI. Parties need to coordinate pickup, payment, and leftovers without leaving the booking context — and need a real thread when the conversation is longer than a glance.
- **Who:** The renter who owns the reservation and the vendor who owns a costume on it. Not guests, not admins (unless they are a participant), not CART drafts.
- **Success:** On any non-CART reservation, both parties can open a compact thread, send a message, open the full page, see the same history, and keep sending after completed/cancelled/rejected.

---

## Decisions

| Topic | Decision |
|-------|----------|
| Product sequence | Thread UI first. Inbox, unread, notifications, realtime are later specs. |
| Placement | **Hybrid.** Compact inline on the booking + dedicated full page. One shared component, two densities. |
| Compact | Last **3** messages, short composer, “Open conversation” link. |
| Full page (renter) | `/reservations/[id]/messages` |
| Full page (vendor) | `/vendor/reservations/[id]/messages` |
| Availability | Any reservation whose `status !== "CART"`. Includes pending payment through completed, cancelled, and rejected. |
| Terminal statuses | Composer **stays enabled** after completed, cancelled, and rejected. |
| Implementation | `useReservationThread` + `ReservationThread` (`compact` \| `full`). No React Query. No new backend. |
| API | Existing `GET`/`POST /api/reservations/:id/messages`. Helpers move to a dedicated client module. |
| Poll | Every **12s** while `document.visibilityState === "visible"`. Pause when the tab is hidden. |
| Send | Trimmed text only. Optimistic bubble, then replace with the server row. |
| Attachments | None. Text only. |
| Max length | Client cap **2000** characters. Disable send when empty after trim. |
| Identity | Mine vs theirs: `sender_id === auth user.id`. No sender name on the Message row from the API. |
| Counterpart (renter) | Costume `owner.VendorProfile.business_name`, else `owner.name`, else `"Vendor"`. |
| Counterpart (vendor) | Reservation `User.name`, else `"Renter"`. |
| Header costume name | First item’s costume name, else `Reservation #id`. |

---

## Non-Goals

- Inbox / messages list across bookings
- Unread counts, last-read, read receipts
- In-app or email notifications when a message arrives (`messages_email` / `messages_push` prefs stay unused)
- WebSocket / SSE live delivery
- Image or file attachments
- Pre-booking inquiry (no reservation yet)
- Admin moderation of threads
- Dispute thread UI (separate `dispute_messages`)
- New `GET /reservations/:id` endpoint
- Changing `sanitizeInternalNext` to allow `/vendor/...` post-login `next` URLs
- Adding a web test runner

---

## Architecture

```
ReservationThread (density: compact | full)
  └─ useReservationThread(reservationId)
        ├─ GET  /api/reservations/:id/messages
        ├─ POST /api/reservations/:id/messages  { content }
        └─ 12s poll while tab visible

Renter
  ActiveReservationCard  → compact (hidden if status === "CART")
  /reservations/[id]/messages → full

Vendor
  Reservation detail dialog → compact
  /vendor/reservations/[id]/messages → full
```

Realtime later replaces the timer inside `useReservationThread`, not the component tree.

---

## Units

### `apps/web/src/lib/reservationMessages.ts`

**Does:** Client types and fetch helpers for reservation messages.

**Use:** `listReservationMessages(id)`, `createReservationMessage(id, content)`.

**Depends on:** `apiFetch`.

Move `Message`, `listReservationMessages`, and `createReservationMessage` out of `apps/web/src/lib/vendor.ts`. `vendor.ts` may re-export for compatibility; new code imports this module.

`Message`:

```ts
{ id: number; reservation_id: number; sender_id: number; content: string; created_at: string }
```

### `apps/web/src/lib/useReservationThread.ts`

**Does:** Load, poll, send, optimistic append, error/sending flags.

**Use:** `const thread = useReservationThread(reservationId)` from both densities.

**Depends on:** `reservationMessages`, `useAuth` (for `sender_id` on optimistic rows).

Behavior:

1. If `reservationId` is missing or `<= 0`, do nothing.
2. On mount / id change: fetch list. Track `loading`, `loadError`.
3. Poll every 12s when visible. On poll success, **replace** the list with the server list, then **re-attach** any in-flight optimistic rows not yet present (match by temp id, not by content).
4. Poll failure: keep the current list; do not clear it. If the list is still empty and first load failed, keep `loadError`. Otherwise stay silent.
5. `send(content)`: trim; no-op if empty or already sending or over 2000 chars. Append `{ id: tempId, sender_id: user.id, content, created_at: now }` with a negative temp id. POST. On success, replace that temp row with the server message. On failure, remove the temp row, return the failed text so the UI can restore the composer, set `sendError`.
6. `retryLoad()` re-runs the initial fetch.
7. Clear the interval on unmount and when the tab is hidden.

### `apps/web/src/components/chat/ReservationThread.tsx`

**Does:** Render the thread. Does not fetch except through the hook.

**Props:**

- `reservationId: number`
- `density: "compact" | "full"`
- `currentUserId: number`
- `counterpartName: string`
- `costumeName: string`
- `statusLabel?: string`
- `dateRangeLabel?: string`
- `fullHref: string` (compact uses this for “Open conversation”; full ignores)
- `backHref: string` (full uses this; compact ignores)

**Compact:** last 3 messages (oldest of those three first), single-line input, Send, link to `fullHref`. Empty: “Message {counterpartName} about this booking.”

**Full:** back link, costume name as title, subtitle `{counterpartName} · {dateRange} · {status}`, all messages, textarea, Send. Empty: short empty stage, composer still shown.

**Mine vs theirs:** `message.sender_id === currentUserId` → right-aligned, coral bubble, no name. Others → left-aligned, muted bubble, no per-bubble name (the header already names the counterpart; only two parties exist).

Message list uses `role="log"` and `aria-live="polite"`. Auto-scroll to bottom on new messages when the user is already near the bottom; do not yank scroll if they scrolled up.

### Renter embed

`ActiveReservationCard`: if `reservation.status !== "CART"`, render compact `ReservationThread` below existing booking actions. `fullHref` = `/reservations/${id}/messages`. Counterpart from costume owner as in Decisions.

### Vendor embed

Reservation detail dialog on `apps/web/src/app/vendor/reservations/page.tsx`: compact thread in the dialog body. `fullHref` = `/vendor/reservations/${id}/messages`. Counterpart from `reservation.User?.name`.

### Full pages

Both pages are client pages (auth + fetch).

**Renter** `apps/web/src/app/reservations/[id]/messages/page.tsx`:

- Unauthenticated → `/login?next=/reservations/{id}/messages` (this path is allowed by `sanitizeInternalNext`).
- Load `myReservations()`, find `id`. If missing or `status === "CART"` → “This conversation isn’t available.” + link to `/reservations`.
- Else render full `ReservationThread`.

**Vendor** `apps/web/src/app/vendor/reservations/[id]/messages/page.tsx`:

- Uses existing `vendor/layout.tsx` auth (redirect to `/login` if logged out; do not change global `next` rules).
- Load `listVendorReservations()`, find `id`. If missing → unavailable. Vendor list does not include CART for the vendor’s received bookings.
- Else render full `ReservationThread` with `backHref=/vendor/reservations`.

---

## Data flow

1. **Context:** Compact receives reservation from parent. Full page finds it in the existing list endpoints (no get-by-id API).
2. **Messages:** only via `useReservationThread`.
3. **No shared cache** between compact and full in this slice. Opening the full page fetches again.
4. **No notifications** on send.

---

## Error handling

| Case | Behavior |
|------|----------|
| Load 401 | Renter full page: login with `next`. Compact: parent page already requires auth. |
| Load 403/404 | Full: “This conversation isn’t available.” Compact: inline error + Retry. |
| Load other error | Inline error + Retry. Do not toast the initial load. |
| Empty thread | Not an error. Compact prompt / full empty stage. Composer ready. |
| Send failure | Remove optimistic row, restore text in composer, error under the field **and** a toast. Poll continues. |
| Poll failure | Silent if messages already shown. Retry next tick. Never replace the list with empty on failure. |
| CART on dedicated URL | Same unavailable state as 404. |

---

## Visual notes

Follow SnapCos: Host Grotesk titles on the full page, coral send button, `rounded-xl` bubbles, warm canvas / dark stage tokens already in the app. Compact should look like a section of the reservation card/dialog, not a floating chat widget. No new brand colors.

---

## Testing

No new test runner. No backend changes, so no new Vitest cases unless a tiny pure helper is extracted (e.g. counterpart name). Prefer putting that helper next to the component and covering it only if it is non-trivial.

**Browser (required):**

1. Renter compact on a non-CART booking: empty → send → bubble appears; “Open conversation” goes to `/reservations/{id}/messages` with the same text.
2. Renter full page: send, back to `/reservations`.
3. CART draft: no compact section; `/reservations/{cartId}/messages` is unavailable.
4. Vendor dialog compact + `/vendor/reservations/{id}/messages` send/load.
5. Logged-out renter hits the chat URL → login → returns to the thread.
6. Reservation that is not yours → unavailable.
7. Completed (or cancelled) reservation: composer still sends.

---

## Follow-up specs (do not implement here)

1. Inbox + unread  
2. Notifications on new messages  
3. Realtime (replace the 12s poll inside `useReservationThread`)
