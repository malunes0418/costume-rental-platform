⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/vendor/messages`
- **Page:** `apps/web/src/app/vendor/messages/page.tsx` — a client page whose only render is `<ConversationInbox basePath="/vendor/messages" />`
- **Inbox:** `apps/web/src/components/chat/ConversationInbox.tsx` (`isVendor` is `basePath === "/vendor/messages"`)
- **Shell:** `apps/web/src/app/vendor/layout.tsx`. For `vendorStatus === "APPROVED"`, a `h-screen overflow-hidden` rail (`w-64`, `bg-card`) and a scrolling main (`flex-1 overflow-y-auto bg-muted/40`). Storefront `Navbar` is not rendered: `ConditionalNavbar` returns null for `/vendor` and `/vendor/*`.
- **Evidence:** source only. No detect CLI, no live server, no browser, no overlay. Nothing below is a claim about pixels on a running page.

## Design Health Score

**19/40 (47%) — Poor.** The thread can be written; the vendor console around it fights the job. One more point would clear Acceptable. A 4 is excellent, and these scores are not that.

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | Failed reservation open is silent when any thread exists (F1). Profile loading paints the catalog skeleton (F10). F1, F10 → 3 |
| 2 | Match System / Real World | 3 | House language in the eyebrow, generic "Messages" as the title, "General" when a look is missing (F4, F6). F4, F11 → 4 |
| 3 | User Control and Freedom | 2 | Desktop bubble and "Message renter" open a second docked chat instead of this board (F3). F3 → 3 |
| 4 | Consistency and Standards | 2 | Nav, popover, and page name the same place three ways and select threads two ways (F3, F4). F3, F4, F7 → 3 |
| 5 | Error Prevention | 2 | A failed booking deep-link then auto-opens the latest thread (F1, F6). F1 → 3 |
| 6 | Recognition Rather Than Recall | 2 | Open thread header is the renter and activity only; the booking is not on the board (F5, F6). F5, F6 → 3 |
| 7 | Flexibility and Efficiency | 1 | No search, unread filter, or keyboard send (F9). F9 → 2 |
| 8 | Aesthetic and Minimalist Design | 2 | A notifications hero plus a 70vh card inside a shell that already fills the screen (F2). F2 → 3 |
| 9 | Error Recovery | 2 | Send keeps the draft and offers Retry on load failure; reservation open does not (F1). F1 → 3 |
| 10 | Help and Documentation | 1 | Vendor empty state explains the quiet and offers no next step (F8). F8 → 2 |
| **Total** | | **19/40** | **Poor** |

**Cognitive load: high (5 of 8 checklist items fail).**

- **Single focus fails.** Replying competes with a 4xl/5xl "Messages" hero, a seven-item rail, and a second messages button in that same rail.
- **Chunking fails.** Approved nav is one flat list of seven: Overview, Inventory, Messages, Reservations, Earnings, Subscription, Settings. Operational items are not a group.
- **Grouping passes.** List and thread sit in separate `panel-card`s; the rail is a rail.
- **Visual hierarchy fails.** The loudest type is the page title. The renter, the look, and the reply are smaller and lower.
- **One thing at a time passes** for the master-detail itself. Desktop keeps the list beside the thread (`lg:grid-cols-[minmax(260px,340px)_minmax(0,1fr)]`). Below `lg`, the list hides once `?c=` is set, with an "All messages" control.
- **Minimal choices fails** at the shell. "Messages" in the nav and the chat bubble are both visible, and on a viewport at least 1024px wide they do not do the same thing (F3).
- **Working memory fails.** The booking that opened the thread is not repeated in the thread. On a narrow viewport the list (the only costume line) unmounts.
- **Progressive disclosure passes** for multi-costume entry: `ReservationCostumePicker` asks "Which costume?" before `openConversation`.

**Emotional journey.** The peak an approved vendor needs is the renter, the look, and a reply already in reach. The source puts a call-board eyebrow on a marketing header first. A successful send does end cleanly (`Sending…`, draft cleared, coral own-message bubble). The valley is a booking link that can fail quietly and leave the latest other thread selected.

## Design specificity

**Partly authored. The rail is SnapCos. The board is the renter inbox with three strings changed.**

**LLM assessment.** `.impeccable.md` asks the vendor workspace to feel theatrical, premium, and operationally clear: cream card rail, coral pill for the active item, gold "House plan · Active", Host Grotesk titles, and page names like "Front of house" and "Looks on the floor". The approved layout matches that rail. `ConversationInbox` does not grow a vendor board from it. `isVendor` swaps the eyebrow to "House · Call board", the deck to "Questions about looks and bookings land here — one thread per costume.", and the empty line to "Inquiries from renters will show up here." The `h1` stays "Messages". The hero reuses `notifications-hero-glow`. `account-page-shell` (the coral/gold radial wash on `/messages`) is applied only when `!isVendor`, so this route sits on the layout's flat `bg-muted/40`. A marketplace inbox with the eyebrow edited could ship this unchanged. The missing product-specific object is the booking: which look, which reservation, what the vendor should do next.

**Deterministic scan.** Skipped. Detect CLI was not run. An empty scan is not a clean scan.

**Visual overlays.** Skipped. No live page, no injection, no overlay.

## Overall impression

`/vendor/messages` is a route alias. The approved vendor never gets a console built for a renter thread; they get the shared inbox dropped into a main pane that already scrolls, under a hero that repeats the nav label, with a thread pane sized to `70vh` of the browser rather than the space beside the rail. The sidebar does the brand job well and then adds a second, differently behaved inbox on top of the first. The single best fix is a vendor shell mode: one board, fitted to the rail, with the look and the reservation in the thread header.

## What's working

1. **The rail knows where you are.** For an approved vendor, Messages is in `OPERATIONAL_NAV` (after Inventory, before Reservations) only when `canAcceptReservations` is true. Active state is `pathname.startsWith("/vendor/messages")` with `bg-primary`. Unread uses `totalUnread` from `useMessenger`, capped at `9+`, and the badge inverts to `bg-primary-foreground text-primary` when the item is active. The storefront navbar stays out of the way.
2. **A look is a thread, and a multi-look booking asks first.** Copy states one thread per costume. `ReservationCostumePicker` stops a multi-costume reservation open until a look is chosen ("This reservation includes more than one costume. Choose which look to message about."). When `row.costume` exists, `ConversationThread` renders `CostumeBanner` (image or initial, name, price or status).
3. **Reply failure keeps the words.** Inbox density uses a textarea with `${draft}/${MESSAGE_MAX_LENGTH}` (`2000`), Send disabled until the trim is non-empty and in range, and `Sending…` while `sending`. A failed send restores the draft and toasts "Unable to send message." Load failure shows the error and a Retry button. The inbox skeleton is a list plus a tall pane, which matches this screen once `ConversationInbox` is mounted.

## Priority issues

### F1 · P1 — A failed booking open can select a different renter

- **What:** `/vendor/reservations/[id]/messages` redirects to `/vendor/messages?reservation=${id}`. If that reservation cannot be resolved, `failOpen` toasts "Unable to open this conversation." only when `inboxCountRef` is 0, then `router.replace(basePath)`. When the inbox is already non-empty, there is no toast. A separate effect then runs if there is no `c`, no `reservation`, and the inbox is ready: on `min-width: 1024px`, or when the inbox length is 1, it `router.replace`s to `?c=` of `inbox[0]`. `listInbox` orders rows by `updated_at DESC`, so that row is the most recently updated conversation, which may not be the booking the vendor just tried to open.
- **Why:** The vendor came to answer one renter and can land in another thread with the composer live.
- **Fix:** On a failed reservation open, always show the error, and do not auto-select. Keep an explicit failure state that names the reservation id and links back to `/vendor/reservations`. Run auto-select only for a plain visit to `/vendor/messages`, never after `failOpen`.

### F2 · P1 — The board does not sit in the vendor pane

- **What:** The page adds no vendor frame. The inbox root is `min-h-screen` plus `mx-auto max-w-[1200px] px-6 pb-24 pt-10`. Above the work is a `rounded-2xl` hero (`px-6 py-8 sm:py-10`, eyebrow, `h1` at `text-4xl md:text-5xl`, deck). The thread card is `h-[min(70vh,40rem)] min-h-[24rem]`. The approved layout main is already a full-height scroller beside a `w-64` rail; under `md` it also keeps an `h-16` bar inside `h-screen`. With `box-sizing: border-box` from the global preflight, `min-h-screen` includes that padding, and the hero plus a viewport-tall card still stack past one screen, so the main pane scrolls and the message log scrolls inside the card.
- **Why:** The reply is the task. The composer is pinned to the bottom of a `70vh` card that starts after the hero, so the shell scrolls to reach it. Front of house and Looks on the floor use an eyebrow and a title in the page flow (`mb-8`, no hero card). This route uses the notifications hero instead.
- **Fix:** Add a vendor layout mode from this page: drop `min-h-screen` and the hero card, use the same eyebrow-plus-title row as inventory, and make the split `flex-1 min-h-0` so the list and the log scroll inside the rail's main. Size the thread to the pane, not to `70vh`.

### F3 · P1 — The sidebar offers a second inbox that does not drive this page

- **What:** The approved rail renders Messages and, in the footer, `MessageCenterButton` (icon, `navbar-utility-btn` at `2.25rem`, `aria-label` "Messages"). The `md:hidden` bar renders that button again. The popover is titled "House calls" / "Messages" and lists the same `inbox`. On `min-width: 1024px`, choosing a row calls `selectInboxConversation`, which `setDock`s a thread and does not set `?c=`. Under that breakpoint it `router.push`es `/vendor/messages?c=`. `MessengerDock` is mounted from the root layout for any non-admin with a non-empty dock (`fixed bottom-0 right-0 z-[200]`, expanded card `h-[420px] w-[280px]`, `hidden` below `lg`). It is not hidden on `/vendor/messages`. Reservations' "Message renter" calls `openThread`, which on that same desktop breakpoint docks and does not navigate here.
- **Why:** A vendor who is already in a renter thread can open another renter in a floating dock, or can press "Message renter" on a booking and never arrive on this board. "See all messages" pushes `/vendor/messages`, which is the page they are on.
- **Fix:** On `/vendor/messages`, do not render the bubble, and do not show the dock. Point "Message renter" at `/vendor/messages?reservation=` (the redirect route already exists) so desktop and phone share one board.

### F4 · P2 — Vendor copy is a string swap on the customer inbox

- **What:** Nav label "Messages". Page eyebrow "House · Call board". Popover eyebrow "House calls". `h1` "Messages" on both `/messages` and `/vendor/messages`. Design context names the other vendor pages "Front of house" and "Looks on the floor"; this surface has no house title. The hero class is `notifications-hero-glow`. The vendor branch skips `account-page-shell`.
- **Why:** The rail feels like the house. The board feels like the account messages page set into the rail. The vendor cannot learn one name for the place they are.
- **Fix:** One name in the nav, the page title, and the popover. Use the inventory header rhythm (muted eyebrow, Host Grotesk title, one-line deck) and retire the notifications hero on this route.

### F5 · P1 — The open thread does not hold the booking

- **What:** The thread header renders the counterpart name (`font-display text-xl md:text-2xl`) and `formatActivityStatus` ("Active now", "Offline", or "Last active …"). `CounterpartMenu` adds "View profile" when `profile_url` matches `/vendors/:id` or `/users/:id`, and a disabled "View profile" otherwise. `reservationId` from the query is passed into `send` as `reservation_id` and is not shown. `CostumeBanner` renders under that header only when `selectedRow.costume` is set, and its link is only `/costumes/:id` (see F7). Below `lg`, the list is `hidden` while a conversation is open, so the costume line on the row is gone.
- **Why:** The deck promises one thread per costume. An approved vendor answering a renter still has to remember which look and which booking. Profile is the menu; the reservation is not.
- **Fix:** Put the look (name and thumb) and a link to `/vendor/reservations/:id` in the thread header whenever the row or the `reservation` query has them. Keep that header when the list is hidden.

## Persona red flags

**Approved vendor, handling a renter thread.** Boutique owner, house already approved, `canAcceptReservations` true, rail showing "House plan · Active". Job: answer the renter about a specific look and booking without leaving the house console.

- **The board opens on a title, not the renter.** They already chose Messages, or followed an unread chip on Front of house (`/vendor/messages`). The first content in source order is the hero "Messages" and a sentence they have read before. The renter name is inside the list or, after auto-select, inside the card below it.
- **Desktop "Message renter" does not open this page.** From a reservation, `openThread` docks a 280×420 chat at the corner when the viewport is at least 1024px wide. The vendor who then opens Messages in the rail can have that dock still up: dock state clears on user id/role change, not on pathname change. Two composers, two renters, one corner of the shell.
- **The booking they clicked can disappear.** The reservation redirect only sets `?reservation=`. If resolve fails and they already have threads, `failOpen` swaps the URL to the bare board and the wide-layout effect selects `inbox[0]` (latest `updated_at`) with no toast. The composer is ready in a thread they did not choose.
- **The look is easy to lose once the thread is open.** Header: name and activity. The look is a banner under that, and only if `costume` is on the row. The list's accessible name is `Conversation with ${name}` plus an unread count — the costume title is not in it. Two looks for one renter share a name in that label. A missing costume is the literal subtitle "General".
- **The look link leaves the house.** When the banner can link, it goes to the public costume page, which is outside the vendor rail (`ConditionalNavbar` shows the storefront navbar there). There is no control back to the reservation they are discussing.
- **The quiet house is a dead end.** With an empty inbox and no `c`, the vendor sees "Quiet house", "No conversations yet", and "Inquiries from renters will show up here." The "Browse costumes" button is rendered only for `!isVendor`. Nothing points at Looks on the floor or Reservations.
- **The rail bubble is a second call board.** It sits under the active Messages item, repeats the unread count, and on a wide viewport opens the dock instead of setting `?c=` on the page in front of them.

## All findings

14 findings. Priority issues above are F1–F5. The table is the full set.

| ID | P | H | Where | What | Fix |
|----|---|---|-------|------|-----|
| F1 | P1 | 1 | `ConversationInbox` `failOpen`; auto-select effect; `vendor/reservations/[id]/messages` redirect | Toast only when the inbox is empty; then `replace(basePath)`. Wide viewports (or a one-thread inbox) then select `inbox[0]`, the latest `updated_at` row. | Always surface the failure, name the reservation, and skip auto-select after `failOpen`. |
| F2 | P1 | 8 | `vendor/messages/page.tsx`; `ConversationInbox` root, hero, thread card; approved `vendor/layout.tsx` main | `min-h-screen`, `pt-10 pb-24`, notifications hero, and `h-[min(70vh,40rem)]` stack inside a main that already scrolls beside the rail. | Vendor mode: inventory-style header, pane fills the main, log scrolls inside it. |
| F3 | P1 | 3 | Vendor layout footer and mobile bar; `MessageCenterButton`; `selectInboxConversation` / `openThread`; root `MessengerDock` | Messages nav plus a chat bubble. At `min-width: 1024px` the bubble and "Message renter" dock a second chat and do not set `?c=`. Dock stays mounted on this route. | One board. Hide bubble and dock on this route. Route reservation messaging to `?reservation=`. |
| F4 | P2 | 4 | `isVendor` copy in `ConversationInbox`; nav label; popover header | "Messages", "House · Call board", and "House calls" name one surface. Hero is the notifications glow. Vendor route skips `account-page-shell`. | One house title and the same header rhythm as Inventory. |
| F5 | P1 | 6 | Thread header in `ConversationInbox`; `ConversationThread` props | Header is renter plus activity. `reservationId` is sent with the message and never shown. Banner is conditional and sits under the header. Narrow viewports hide the list. | Look, thumb, and reservation link in the header, still visible when the list is hidden. |
| F6 | P2 | 6 | Inbox row map in `ConversationInbox` | Costume is `row.costume?.name ?? "General"`, text only. `aria-label` is the person (and unread count). The popover row in `MessageCenterButton` shows `CostumeThumb` plus the title. | Same thumb and look name as the popover. Put the look in the accessible name. Replace "General" with house language when there is no costume. |
| F7 | P2 | 4 | `CostumeBanner` `costumeDetailHref` | The only look link matches `/costumes/:id` and leaves the vendor console for the public PDP. A `detail_url` that fails that pattern becomes "Unavailable" and is not a link. | Link the vendor banner to the inventory look or the reservation, and keep the public page as a secondary action. |
| F8 | P2 | 10 | Vendor empty branch in `ConversationInbox` | "Quiet house" / "No conversations yet" / "Inquiries from renters will show up here." No CTA. "Browse costumes" is renter-only. | Actions to `/vendor/inventory` and `/vendor/reservations`. |
| F9 | P2 | 7 | Inbox list and `ConversationThread` composer | No search, no unread filter, no thread keyboard move. The inbox composer is a textarea; Enter is a newline; Send is the submit control. No shortcut hint. | Filter by unread, renter, and look. Submit on Cmd/Ctrl+Enter and say so next to the count. |
| F10 | P2 | 1 | `vendor/layout.tsx` loading return | While auth or `getVendorProfile` is in flight, every vendor route including Messages renders the catalog skeleton (hero, chips, costume-card grid), then the inbox skeleton replaces it. | A shell skeleton, or the inbox skeleton, for this route. |
| F11 | P2 | 2 | `useMessenger` inbox consumed unfiltered; `ConversationService.listInbox` | The board lists conversations where the user is renter or vendor (`Op.or`), with no house-side filter and no role label. The deck still says inquiries from renters. | Scope `/vendor/messages` to rows where this user is the vendor, or mark the other rows. |
| F12 | P3 | 4 | House chip in `vendor/layout.tsx` | The house name row is a `div` (`aria-label` `House: ${storeName}`) with `ChevronDownIcon`. It is not a menu. | Remove the chevron until a house switcher exists. |
| F13 | P3 | 4 | `navItems` in the approved rail | Seven uppercase links in one `gap-1` list. Messages sits in that list only after `canAcceptReservations`. | Group floor / bookings / house, and keep Messages with Reservations. |
| F14 | P2 | 6 | Thread `<button>` classes in `ConversationInbox`; mobile bar controls | Thread rows set hover background and do not set `focus-visible`. `CounterpartMenu` does (`focus-visible:ring-2`). The mobile menu button is `size-9` (2.25rem) and `navbar-utility-btn` is the same 2.25rem square, under a 44px target. | Visible focus on each row. Size the mobile menu and messages buttons to at least 44px. |

Questions skipped: delegated summary run
