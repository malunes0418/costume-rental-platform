⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

Storefront route `/messages`. Page `apps/web/src/app/messages/page.tsx` renders `ConversationInbox` with `basePath="/messages"` after `useAuth` resolves a user. Chrome is `apps/web/src/app/layout.tsx` (`ConditionalNavbar`, `MessengerProvider`, `MessengerDock`) plus the storefront `Navbar`.

Read for this pass: `.impeccable.md`, the inbox, and one level of its main children (`ConversationThread`, `CounterpartMenu`, `MessageAvatar`, `ReservationCostumePicker`). Supporting source for the reservation thread and chrome: `CostumeBanner` (rendered by the inbox thread), `MessageCenterButton`, `MessengerDock`, `MessengerContext.selectInboxConversation`, `conversations.ts` inbox types, and `useConversationThread` error strings. No detect CLI, no browser, no runtime. Empty, logged-out, and loading judgments below are what the render branches do, not observed screens.

## Design Health Score

Scale used for the rating label: 0–11 Critical, 12–19 Poor, 20–27 Needs work, 28–35 Good, 36–40 Excellent. The provided rubric defers these cuts to `critique.md`, which was not in the repo extract, so the labels are those cuts applied to the scores below. None of the 10 heuristics is n/a.

| # | Heuristic | Score | What earns the next point |
|---|-----------|------:|---------------------------|
| 1 | Visibility of system status | 2 | F4: one skeleton that matches the two-pane inbox, a visible "redirecting to log in" state instead of `null`, and an in-page opening/failure status for `?reservation=` even when the inbox already has rows |
| 2 | Match between system and real world | 3 | F5: a reservation thread named as a booking (look, dates, house), with list fallback and banner subtitle that mean the same thing a renter means |
| 3 | User control and freedom | 2 | F2: wide layout can show the list without opening `inbox[0]`; dismissing or failing a reservation link does not mark another thread read |
| 4 | Consistency and standards | 2 | F3: on `/messages`, the navbar message control selects the page thread; the dock is not a second transcript on this route |
| 5 | Error prevention | 2 | F7 with F2: unsent text survives a thread switch, and mark-read runs only after the renter activates that row |
| 6 | Recognition rather than recall | 2 | F1: look, dates, and booking stay on the open thread after the URL settles on `?c=` |
| 7 | Flexibility and efficiency of use | 1 | F8: thread search, plus Ctrl/Cmd+Enter to send, without extra chrome on the empty path |
| 8 | Aesthetic and minimalist design | 2 | F6: the two-pane inbox leads; the house voice stays as one eyebrow, not a hero card above the work |
| 9 | Help users recognize, diagnose, and recover from errors | 3 | F2: a failed reservation open always names the failure and offers a way back to that booking, including when the inbox is not empty |
| 10 | Help and documentation | 1 | F5: one task line on the empty inbox and on a reservation thread for how a renter messages a house about a booking |

**Total: 20/40. Rating: Needs work.**

Cognitive load checklist: 5 failures (single focus, chunking, visual hierarchy, working memory, progressive disclosure). Grouping, one decision at the composer, and a single primary Send pass. 4+ failures is high load. The reservation path is a memory bridge: the booking the renter clicked is not on the thread they land in.

## Design specificity

`.impeccable.md` asks for a theatrical, playful, premium, trustworthy house: coral, gold, and curtain black, utility-forward storefront chrome, and Host Grotesk with Source Sans 3. This route uses the account shell that is actually in CSS: `.account-page-shell` coral/gold radials, `panel-card`, `bg-brand-coral-soft` selection, coral unread pills, `shadow-coral`, and 10px uppercase tracking labels. Copy is in that voice: eyebrow "Your account · House calls", empty kicker "Quiet house", body "Talk with costume houses about looks, fittings, and bookings." The route has no locked 1:1 string in the design context (unlike browse, cart, and login).

The layout is a marketplace account inbox: catalog search and cart stay in the navbar, then a notifications-style hero (`notifications-hero-glow`, display title at `text-4xl` / `md:text-5xl`) sits above a two-column thread list. That is the generic SaaS master-detail the brief tells the product to avoid, with costume nouns on it. Root `layout.tsx` loads Fraunces as `--font-display` and Plus Jakarta Sans as `--font-sans`. The page's display titles follow those variables, so this screen cannot be the locked Host Grotesk / Source Sans 3 pair until the root fonts change. Coral is used for the unread count and the primary Send button class path; the hero glow spends the accent before the renter has a task.

## Overall impression

A logged-in renter with threads gets a recognizable two-pane inbox: who, which look, last line, unread count, then a composer with a 2,000-character counter. The reservation job is thinner than that. `/messages?reservation=` can open a conversation, and a multi-look booking asks "Which costume?" first. After that, the page stores the thread as `?c=` only. The inbox row type has costume and counterpart, not a reservation. The open thread shows the person and, when the row has a costume, a `CostumeBanner` (name and `price_or_status`). Dates, status, and booking id are not in the header, the banner, or the composer once the query param is gone. `reservation_id` is attached to `send()` only while `reservation` is still on the URL.

Logged-out: `isLoading` renders `MessagesPageFallback`. When loading finishes without a user, the page returns `null` and `router.replace("/login?next=/messages")`. The storefront navbar remains (Log in / Sign up; the message icon returns null without a user). There is no logged-out explanation on the route itself.

Loading: auth fallback is one full-width `70vh` block under three text skeletons. Suspense and the empty-inbox fetch use a list column plus a `70vh` pane. A reservation open that already has inbox rows skips that skeleton (`opening` is only combined with `inbox.length === 0`). Thread fetch with no messages shows two bubble skeletons. Send sets the button label to "Sending…" and disables the composer.

Empty: with a ready, empty inbox and no `c`, the page shows "Quiet house" / "No conversations yet" / "Browse costumes to message a house." and a link to `/`. A selected thread with no messages and no load error says "No messages yet. Say hello to {counterpart}." Wide viewports, or a single thread, then replace the URL with `inbox[0]`, so the "Select a conversation" pane is the branch before that effect, not a stable desktop state.

## What's working

- The ready empty inbox (when the reservation picker is closed) states the situation and offers one coral primary action. A selected thread with no messages addresses the counterpart by name.
- Each list row is a button whose accessible name includes the person and, when unread, the count. Activity is text ("Active now", "Offline", or "Last active …"). The online dot is `aria-hidden`. Send keeps the failed draft, shows `sendError` under the composer, and toasts "Unable to send message." Initial load failure shows the API message or "Unable to load messages." plus Retry.
- Below `lg`, choosing a thread hides the list and shows "All messages". A multi-costume reservation explains the choice in the dialog title and description, and the shared dialog content includes a Close control that calls `onClose`.

## Priority issues

### F1 — P1 — Reservation identity does not survive the open

**What:** A successful open calls `router.replace(\`${basePath}?c=${id}\`)`. `ConversationThread`'s `reservationId` is only `searchParams.get("reservation")`. `InboxRow` has no reservation fields. The thread header is the counterpart name (or "Conversation" if that id is not in the current inbox). `CostumeBanner` renders only when `selectedRow.costume` is set, and it shows the look name plus `price_or_status` or the word "Unavailable".

**Why:** A renter who came from a booking has to remember which reservation this thread is. The next send omits `reservation_id` because the param is gone. The picker listed image and name only, so dates were never on screen.

**Fix:** Keep the booking on the thread after the URL settles: look, dates, status, and id in the header, and pass that id into `send()` from thread state rather than from the leftover query param.

### F2 — P1 — Opening the page, or leaving a reservation link, marks another thread read

**What:** When the inbox is ready, there is no `reservation` param and no `c`, and the viewport is at least 1024px or the inbox has one row, the page `router.replace`s to `inbox[0]`. A separate effect calls `markConversationRead` for whatever `c` is set. `failOpen` toasts "Unable to open this conversation." only when `inboxCountRef` is 0; otherwise it replaces to `/messages` with no toast. Picker close does the same replace. On a wide viewport that replace then selects `inbox[0]` and marks it read.

**Why:** A renter can clear unread on a thread they did not choose, and a bad or dismissed booking link can do it with no explanation when they already have conversations.

**Fix:** Leave the list unselected on wide layouts. Mark read only from the row the renter activates. On every failed reservation open, toast which booking failed and link back to it.

### F3 — P1 — Navbar and dock are a second messenger on this route

**What:** `layout.tsx` always mounts `MessengerDock`. The dock renders for a logged-in non-admin when `dock.length > 0`, `fixed` bottom-right, `z-[200]`, `hidden` below `lg`, each expanded panel `h-[420px] w-[280px]`. It does not check `/messages`. The inbox page padding is `pb-24` (96px). The navbar `MessageCenterButton` stays on this route. On a desktop viewport, `selectInboxConversation` pushes `?c=` only when `isDesktopMessengerViewport()` is false; on desktop it `setDock`s an expanded item and `markReadAndRefresh`s that id, without changing the page query.

**Why:** From the full inbox, the message icon can open another transcript over the composer and mark it read while the page selection stays put. The page does not reserve the dock's box.

**Fix:** On `/messages`, do not render the dock. Make the navbar control on this route select `?c=` on the page (the mobile branch already does).

### F4 — P2 — Logged-out, loading, and reservation-open do not share one state

**What:** Auth loading is `MessagesPageFallback`: three text skeletons and one `h-[70vh]` block. Suspense and the empty-inbox loading branch use a 5-row list plus a pane. `!user` returns `null` during the redirect. When `opening` is true and the inbox already has rows, the normal inbox renders, because the skeleton requires `inbox.length === 0`. The multi-costume branch sets the picker and then `setOpening(false)` in `finally` before a costume is chosen. If the inbox is empty, the body is the "No conversations yet" / "Browse costumes" empty state while the dialog is open. Choosing a costume clears the picker (`setReservationPicker(null)`) before `openInboxFromCostume` resolves.

**Why:** Logged-out is a blank frame under the storefront navbar. The first paint's skeleton does not match the inbox. A renter picking a look on an empty inbox is told they have no conversations and should browse. After they pick, the dialog is gone and there is still no opening status if other threads exist.

**Fix:** Use the two-pane skeleton for auth loading. While `!user`, show a one-line redirect state. While the picker is open or the reservation request is in flight, show that booking, not the empty-house CTA.

### F5 — P2 — Empty inbox and row labels point away from the booking

**What:** Renter empty copy is "Browse costumes to message a house." The link is `/`. Rows with no costume use the title "General". `CostumeBanner` shows `price_or_status` only when `detail_url` resolves to `/costumes/:id`; otherwise the second line is "Unavailable". The hero repeats the page as a card (`mb-10`, display title, subtitle) before the list.

**Why:** A renter who has a reservation and no thread yet is sent to the catalog. "General" and "Unavailable" do not say which booking or that the costume page link is missing. The hero makes the tool start lower on the page, which is the mobile thumb-zone problem in F8.

**Fix:** Empty actions: Reservations and Browse. List secondary line is the look name in the foreground. Banner subtitle stays the price or status; a missing link needs its own label. Drop the hero card down to the eyebrow plus the h1.

## Persona red flags for a renter in a reservation thread

Renter who opens `/messages?reservation=…` to talk to a house about a booking. Source path only.

- Several looks: the dialog says to choose a look, with image and name, and no dates or booking id. Behind it, an empty inbox still renders "No conversations yet" and "Browse costumes".
- One look, or after a choice: the URL becomes `?c=` only. The header is the other person. The banner is the costume, not the reservation. Later sends do not include `reservation_id`.
- The open fails and other threads exist: no toast. The next wide-layout paint can open `inbox[0]` and mark it read. The booking link is gone.
- The open fails and the inbox is empty: toast is "Unable to open this conversation." There is no control back to that reservation.
- Close on the picker (`onClose` and the dialog X) also `router.replace("/messages")`, which is the same auto-select path on a wide viewport.
- On a desktop-width navbar, choosing a row in the message popover opens the dock and marks that conversation read. The page thread does not follow. The dock can sit on the composer.
- "All messages" is `lg:hidden`, 10px uppercase, at the top of the column. The composer is inside `h-[min(70vh,40rem)]` under the hero, not pinned to the bottom of the viewport. Enter in the textarea inserts a newline; there is no Ctrl/Cmd+Enter handler.
- Switching `c` remounts `ConversationThread` (`key={conversationId}`). The draft is `useState` in that component. The unsent text is dropped with no warning.
- A costume row whose `detail_url` is missing or not `/costumes/:id` reads "Unavailable" under the look name.
- A thread id that is not in the inbox snapshot yet shows the h2 "Conversation" and no banner. The page does not call `getConversation` to fill that header.

## All findings

| ID | Sev | Heuristic | Finding |
|----|-----|-----------|---------|
| F1 | P1 | Recognition; real world | Reservation id, dates, and status are not on the open thread. Successful open strips `reservation` from the URL, and `send()` only forwards `reservation_id` from that param. |
| F2 | P1 | Control; error prevention; recovery | Wide viewport or a single row auto-opens `inbox[0]` and mark-read runs for `c`. Failed open (inbox nonempty) and picker dismiss replace to `/messages` with no toast, which feeds that auto-open. |
| F3 | P1 | Consistency; aesthetic | `MessengerDock` stays mounted on `/messages` when the dock has items. Desktop navbar selection opens the dock and marks read instead of setting `?c=`. Page padding does not clear a 420px dock. |
| F4 | P2 | Visibility | Logged-out renders `null` during redirect. Auth skeleton is one block; inbox skeleton is two columns. Reservation open with existing rows has no opening state. Empty-house copy renders under the costume picker. The picker closes before open finishes. |
| F5 | P2 | Real world; help; aesthetic | Empty CTA goes to `/` to browse. Missing costume title is "General". Missing costume link is labeled "Unavailable". Hero card repeats the page title above the tool. |
| F6 | P2 | Aesthetic; cognitive load | Eyebrow, `text-4xl`/`5xl` display title, subtitle, and `notifications-hero-glow` sit in a `rounded-2xl` card (`mb-10`) before the inbox. List rows stack name, costume, preview, and activity in the same muted sizes. |
| F7 | P2 | Error prevention | Draft state is inside `ConversationThread`, remounted on `conversationId`. Switching threads drops unsent text with no confirm. |
| F8 | P2 | Flexibility; mobile | No thread search or filter. Textarea has no Ctrl/Cmd+Enter send. "All messages" is a 10px top control, hidden from `lg` up. Composer is in the pane under the hero. Counterpart trigger is `size-7` (28px). |
| F9 | P3 | Consistency | List time is `relativeNotificationTime` ("just now", "5m ago"). Bubble time is `toLocaleString("en-US")` at 10px uppercase tracking. |
| F10 | P3 | Recognition | `?c=` missing from the inbox snapshot renders h2 "Conversation" and skips `CostumeBanner`. Header data is the inbox row, not `getConversation`. |
| F11 | P3 | Recovery; visibility | Initial load error replaces the log with the message and Retry; the composer stays. Poll failure does not set `loadError`. `markConversationRead` failures are an empty catch. `socketConnected` only pauses polling; the page has no connection status. |
| F12 | P3 | Design specificity | `layout.tsx` binds Fraunces and Plus Jakarta Sans. Design context locks Host Grotesk and Source Sans 3. This page's display type follows the root variables. |
| F13 | P3 | Consistency; wayfinding | `/messages` keeps the storefront navbar (catalog search, cart, theme, account). Messages is a menu row and the icon button, with no current-page style. The client page sets no document title; the root default remains "SnapCos - Premium Costume Rentals". |
| F14 | P3 | Recognition | Counterpart menu's "View profile" is a link only when `profile_url` matches `/vendors/:id` or `/users/:id`; otherwise the item is disabled, with no reason. |
| F15 | P3 | Standards | Active thread sets `aria-current="page"` on a list button. Unread count in the page list is in the accessible name and the visible badge is `aria-hidden`. |

## Questions skipped: delegated summary run

Detect CLI and live browser were not run. No live contrast measurement, no timed socket or redirect behavior, no screenshot of empty, logged-out, or loading. Those three states are judged from the render branches named above.
