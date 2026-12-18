⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/reservations/[id]/messages`
- **Page:** `apps/web/src/app/reservations/[id]/messages/page.tsx`
- **Layout:** `apps/web/src/app/layout.tsx` renders `children` inside the root shell. This page calls `redirect()` and returns no UI, so the shell never gets a reservation-messages view.
- **Landing check:** `apps/web/src/app/messages/page.tsx` only, plus the `reservation` read in `ConversationInbox` needed to tell whether that URL is a real thread opener. The inbox was not visually scored.
- **Context:** `.impeccable.md` (vendors and boutique houses; theatrical, playful, premium, trustworthy). This URL is the renter alias, parallel to `apps/web/src/app/vendor/reservations/[id]/messages/page.tsx`.
- **Method:** source read only. Detect CLI skipped. Live browser skipped. No dev server.

## Design Health Score

**n/a.** `ReservationMessagesRedirect` awaits `params.id` and redirects to `/messages?reservation=${id}`. The file contains no elements. Nielsen's heuristics score a rendered interface. A numeric health score here would invent a screen this file does not have.

| # | Heuristic | Score | Reason |
|---|-----------|-------|--------|
| 1 | Visibility of system status | n/a | This route renders no status, progress, or confirmation. |
| 2 | Match between system and the real world | n/a | This route renders no labels or copy. |
| 3 | User control and freedom | n/a | This route renders no exit, cancel, or undo control. |
| 4 | Consistency and standards | n/a | This route renders no visual or interaction pattern. |
| 5 | Error prevention | n/a | This route renders no form, constraint, or confirmation. |
| 6 | Recognition rather than recall | n/a | This route renders no options or contextual cues. |
| 7 | Flexibility and efficiency of use | n/a | This route renders no accelerator or alternate control. |
| 8 | Aesthetic and minimalist design | n/a | This route renders no layout. |
| 9 | Help users recognize, diagnose, and recover from errors | n/a | This route renders no error message. |
| 10 | Help and documentation | n/a | This route renders no help. |

**Cognitive load checklist:** all eight items are n/a. There is no screen on which to judge focus, chunking, grouping, hierarchy, one-decision-at-a-time, choice count, working memory, or progressive disclosure.

The signed-out handoff below is a flow defect (a memory bridge). It is recorded as a finding. It is not converted into a heuristic point.

## Design specificity

**n/a.** The page file has no copy, color, type, spacing, or component. The brand direction in `.impeccable.md` (coral, gold, curtain black, "Snap Into Character") has no surface on this route. Root-layout fonts and the fixed noise overlay belong to the shell; this page does not paint them as its own view.

## Overall impression

The file is a server alias onto the shared inbox. A signed-in renter lands on a real messages screen: `/messages` renders `ConversationInbox` with `basePath="/messages"`, and that inbox reads `reservation` via `parsePositiveInt(searchParams.get("reservation"))`. One costume on the booking opens the thread. More than one opens the reservation costume picker.

A signed-out renter does not finish that handoff. `/messages` waits on auth, then replaces the URL with `/login?next=/messages`. Login honors `next` for a customer (`resolvePostLoginPath` returns the sanitized `next` when the default post-login path is `/`), so they return to `/messages` with the reservation id gone. On a wide viewport, or when the inbox has a single thread, `ConversationInbox` then replaces the URL with `?c=` for `inbox[0]`.

## What's working

- The page has one job, and the signed-in job completes: the dynamic id is placed on `/messages?reservation=:id`, and `ConversationInbox` already uses that parameter to open the booking.
- The destination route exists. `apps/web/src/app/messages/page.tsx` is an auth-gated inbox, not an empty stub.
- The renter URL matches the vendor alias in `apps/web/src/app/vendor/reservations/[id]/messages/page.tsx` (`/vendor/messages?reservation=${id}`).

## Priority issues

### P1 — Signed-out return drops the reservation

`apps/web/src/app/messages/page.tsx` sends an anonymous visitor to `/login?next=/messages`. The reservation id this route just wrote is not included in `next`.

A customer who finishes login is sent to `/messages` with no `reservation` and no `c`. `ConversationInbox` then auto-opens `inbox[0]` when that list has one row, or when the viewport is at least 1024px and the list is non-empty. The renter can enter a different booking's thread. A user whose `vendor_status` is anything other than `NONE`, or an admin, never follows `next` at all: `getDefaultPostLoginPath` returns `/vendor` or `/admin`, and `resolvePostLoginPath` ignores `next` in that case.

### P2 — The id is forwarded with no check

`redirect(\`/messages?reservation=${id}\`)` inserts the raw segment. There is no numeric guard and no `encodeURIComponent`. A decoded `&` or `#` in the segment changes the query the inbox reads. A value that stays a single parameter and fails `parsePositiveInt` (not a finite number greater than 0) is treated as "no reservation," which is the same auto-open path as P1.

`Number("12.5")` and `Number("1e2")` are finite and greater than 0, so those segments pass the inbox parser and then miss an integer booking id. `failOpen` in `ConversationInbox` toasts "Unable to open this conversation." only when the inbox is empty. Otherwise it replaces the URL with `/messages` and, on a wide viewport, the auto-open effect can select `inbox[0]`.

## Persona red flags

Red flags for a renter opening a reservation thread. `.impeccable.md` describes house owners and vendors; these notes stay on the renter this URL addresses. No visual red flags are listed, because this file has no visual design.

### Jordan — first time opening a booking thread

- The address reads as reservation messages. This file shows no title, no "opening this booking" line, and no statement of which reservation was requested.
- Signed out, the following URL is login, then `/messages`. The return path does not restate the reservation id, so Jordan has to remember which booking they meant to message.

### Casey — phone, one hand, interrupted

- Signed out, the sequence is this redirect, the messages auth skeleton, then login. Leaving on the login URL stores `next=/messages` only. Returning does not restore the reservation.
- Touch-target size and thumb-zone placement are n/a: this route has no controls.

### Riley — bad id, refresh, wrong thread

- A non-numeric or query-shaped `id` is forwarded as-is (P2).
- Refreshing this URL repeats the same redirect. Refreshing after the login replace cannot recover the reservation, because the id is no longer in the address.
- An unknown booking follows `failOpen`: a toast only when the inbox is empty, then `/messages`, then a possible jump to the first existing thread on a wide viewport.

### Sam — keyboard and screen reader

- This file has no heading, live region, or focusable control. Whether the hop is announced depends entirely on the next document. Contrast, focus rings, and keyboard completion are n/a on this route.

### Alex — already knows the product

- A signed-in renter is one server redirect away from the inbox opener. There is no extra confirm step in this file.
- A signed-out renter still loses the target across login (P1). There is no keyboard path on this route because there is no UI.

## All findings

| ID | Severity | Heuristic score | Evidence | Finding |
|----|----------|-----------------|----------|---------|
| F1 | P1 | n/a — flow defect on the landing handoff (status and recall). No screen to score. | `apps/web/src/app/messages/page.tsx` replaces with `/login?next=/messages`. `apps/web/src/app/login/page.tsx` reads `next`. `resolvePostLoginPath` returns that path for a customer. `ConversationInbox` auto-opens `inbox[0]` when `reservation` and `c` are absent. | The alias writes `reservation`, and the signed-out path deletes it before login. A customer returns to the generic inbox and can be placed in the first thread. A vendor-status or admin account is sent to `/vendor` or `/admin` instead. |
| F2 | P2 | n/a — flow defect (error prevention). No screen to score. | `apps/web/src/app/reservations/[id]/messages/page.tsx` line 9. `parsePositiveInt` in `ConversationInbox`. `failOpen` toasts only when `inboxCountRef` is 0, then `router.replace(basePath)`. | The raw `id` is not encoded or required to be a positive integer. A broken query, a non-numeric id, or a non-integer `Number()` hit never gets an error on this route, and a non-empty inbox can continue into another thread. |

## Questions skipped: delegated summary run

Detect CLI and the live browser were skipped on purpose. No dev server was started. No clarifying questions were asked.
