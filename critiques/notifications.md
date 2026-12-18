⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/notifications`
- **Page:** `apps/web/src/app/notifications/page.tsx` (`NotificationsPage` → `NotificationsPageContent`). Client component. No `metadata` export, so the document title stays the root default, "SnapCos - Premium Costume Rentals".
- **Read one level deep:** `NotificationsHero`, `NotificationRow`, `NotificationDetailPanel`, plus their direct UI dependencies `NotificationTypeChip` and `getNotificationTypeMeta` / `relativeNotificationTime` / `fullNotificationDate` in `apps/web/src/lib/notificationDisplay.ts`.
- **Data:** `Notification` in `apps/web/src/lib/account.ts` is `id`, `user_id`, `type`, `title`, `message`, `is_read`, `created_at?`. No reservation id, payment id, or href. `myNotifications()` is `GET /api/notifications`. `listUserNotifications` returns `created_at DESC`.
- **Layout:** `apps/web/src/app/layout.tsx` mounts `ThemeProvider` (`defaultTheme="system"`), `ConditionalNavbar`, `Toaster` (top-right), and `MessengerDock`. `/notifications` is not an admin, vendor, login, register, or `/oauth` path, so `ConditionalNavbar` renders the storefront `Navbar`: sticky `navbar-shell`, catalog `CostumeSearch`, cart, theme switch, account menu, and `NotificationBell`. The category rail renders only when `pathname === "/"`, so it is absent here. Account dropdown and the mobile drawer list Reservations, Messages, Wishlist, and Settings. They do not list Notifications. `MessengerDock` renders only for a signed-in non-admin with `dock.length > 0`, `fixed` bottom-right, `hidden` below `lg`.
- **Evidence:** Source only. No live UI, no computed contrast, no screen reader pass. Empty, error, and unread behavior below is what the component code branches do.

### States in source

- **Signed out.** `!user && !isAuthLoading` returns its own screen: eyebrow "Call board pass required", h1 "Notifications", one sentence, coral `buttonVariants` link to `/login?next=/notifications`. The hero and the list do not render.
- **Loading.** Initial `isLoading` is true. Auth still resolving also stays on the skeleton, because the fetch effect returns early while `isAuthLoading`. Skeleton is a hero block plus five row bars plus a detail block. Those divs have no accessible name and no `aria-busy`.
- **Empty.** Authenticated, fetch settled, `items.length === 0`: `NotificationsHero` still renders (unread `0`, total `0`, Mark all read disabled) and a second panel says "Quiet house" / "All clear" / "New reservation and payment updates will show up on your call board." with **Browse costumes** to `/`.
- **Error.** The fetch `catch` calls `toast.error` with `ApiError.message` or "Failed to load notifications". It does not set an error flag and does not clear `items`. `finally` sets `isLoading` to false. A first visit starts from `[]`, so a failed first load takes the empty branch above. Mark-all failure toasts and leaves `is_read` unchanged. Single-cue mark-read failure is an empty `catch` in both the effect and `handleSelect`.
- **Unread.** `!is_read` bolds the title, paints `bg-muted/30` when the row is not active, and shows a coral circle with "!". That circle is `aria-hidden`. The active row uses `bg-brand-coral-soft/40` instead of the muted wash. The button has no accessible unread or selected name.

## Design Health Score

Bands match the other critiques in this folder: cut points of a 0–40 scale, applied to the percentage of applicable points. 90%+ Excellent, 70–89% Good, 50–69% Acceptable, 30–49% Poor, under 30% Critical. All ten heuristics apply to this inbox.

| # | Heuristic | Score | Why it applies |
|---|-----------|-------|----------------|
| 1 | Visibility of system status | 2/4 | Skeletons, unread and total counts, active row tint, and a URL `notification` id. A failed first load still presents "All clear". Single-cue read failures are silent. |
| 2 | Match between system and the real world | 2/4 | Titles are plain ("Reservation approved", "Costume delivered", "Supplemental payment requested"). Chips title-case the stored type ("Reservation Fulfillment Updated"). Hero, list, and detail also say cue / call board. |
| 3 | User control and freedom | 2/4 | Navbar, **Log in**, and **Browse costumes** are real exits. Mark all read has no undo. Opening the board marks the newest unread cue read. A stale `notification` id falls through to that same row. |
| 4 | Consistency and standards | 3/4 | `account-page-shell`, `panel-card`, coral primary CTAs, and the hero stat chips match reservations and wishlist. The account menu omits this page. Bell empty copy and "Mark all" do not match the page. |
| 5 | Error prevention | 2/4 | Mark all read is disabled at zero unread and ignores re-entry while `markingAll`. The default selection still POSTs a read for a row the renter did not choose. |
| 6 | Recognition rather than recall | 2/4 | Type, title, clamped message, and relative time are on the row. The full date is on the panel. The related reservation is not. Reservations lives in the account menu, off this screen. |
| 7 | Flexibility and efficiency of use | 1/4 | One path: scan, activate a row, read the panel. Mark all read is the only batch action. No unread filter, no search, no shortcut between cues. |
| 8 | Aesthetic and minimalist design | 2/4 | The list is one column of cues. Above it, a `text-4xl` / `md:text-5xl` "Notifications" hero repeats the job, and the total appears again as "All cues · {n} total". Empty shows both the 0/0 chips and "All clear". |
| 9 | Help users recognize, diagnose, and recover from errors | 1/4 | Load failure is a toast plus the empty-success panel. The toast string does not stay on the page and offers no retry. Mark-one failure has no message. |
| 10 | Help and documentation | 1/4 | Signed-out and empty sentences are the only guidance. An open booking cue does not say where to review or pay. |

**Total: 18/40 (45%) — Poor**

What earns the next point on each heuristic:

1. **Visibility → 3.** Keep a page-level error when the fetch fails, with retry, and stop rendering "All clear" for that case. Name the skeleton ("Loading cues") in a live region.
2. **Real world → 3.** Chip label follows the renter event (delivery, payment, booking), not `notificationTypeLabel(type)`. Keep "Notifications" as the plain name; leave "call board" as the eyebrow.
3. **Control → 3.** Mark read only from an explicit row activation, and offer undo on Mark all read. A `notification` id that is not in the list must not select or mark `items[0]`.
4. **Consistency → 4.** Add Notifications to the account menu and mobile drawer beside Reservations. Use the same empty sentence and the same mark-all label in `NotificationBell` and on this page.
5. **Error prevention → 3.** Do not POST `/api/notifications/:id/read` for the fallback row. Ignore a missing or stale id.
6. **Recognition → 3.** On coral and gold cues, a text action to `/reservations` (Pay by house). The payload has no reservation id, so the fix starts as that list, not a guessed detail URL.
7. **Flexibility → 2.** An unread-only control, plus keyboard movement between rows. Mark all read can stay the batch action.
8. **Aesthetic → 3.** One unread count, a short header, and the first cue title as the loudest type. Drop the second total.
9. **Recovery → 2.** Inline sentence that the call board failed to load, with Retry. Leave a previously loaded list in place when a later refetch fails.
10. **Help → 2.** On the open cue, one line for what to do next, next to the message, for reservation and payment types.

Cognitive load checklist for a renter opening the board to read one booking update:

| Check | Result | Reason |
|-------|--------|--------|
| Single focus | Fail | The first block is the hero: eyebrow, `text-4xl`/`md:text-5xl` title, lede, two stat chips, Mark all read. Catalog search, cart, messages, and the bell stay in the sticky navbar. |
| Chunking | Pass | The hero splits copy from the three controls. A row is type, time, title, and a two-line message. |
| Grouping | Pass | Cues share one `panel-card`. The open cue is a second card. Stats sit together in the hero. |
| Visual hierarchy | Fail | The word "Notifications" is the largest type. The unread mark is a `size-5` circle. The cue title is `text-base`. |
| One thing at a time | Fail | Below `lg` the detail card is the next grid row, after every cue. `router.replace` uses `{ scroll: false }`, so selection does not bring that card up. |
| Minimal choices | Pass | The row is the choice. Page actions are Mark all read, plus Browse costumes or Log in on the empty and signed-out branches. |
| Working memory | Fail | `Notification` has no reservation id. After "Costume delivered" or "Supplemental payment requested", the renter has to know that Reservations is in the account menu. |
| Progressive disclosure | Pass | The row clamps `message` to two lines. The panel shows the rest and `fullNotificationDate`. |

**4 failed checks — high extraneous load.** The task is "read the booking update and act." The board spends the first screen on a title and a count, then withholds the place where the booking is handled.

## Design specificity

`.impeccable.md` asks the storefront to be a utility marketplace: coral, gold, curtain black, "Snap Into Character," and explicitly not a flat admin grid or generic SaaS filler. Account surfaces already share `account-page-shell` (coral and gold radial wash), `panel-card` (rounded-xl, 2px top coral hairline), and uppercase tracked eyebrows.

This page speaks that house. "Your account · Call board", "Quiet house", "All cues", gold for types whose string includes `payment` or `surcharge`, coral for `reservation` / `booking` / `delivery` / `return`. `RESERVATION_FULFILLMENT_UPDATED` (driver assigned, out for delivery, costume delivered, return received, rental completed) and `RESERVATION_VENDOR_REVIEW` (approved / declined) take the coral chip. Surcharge types hit the gold branch first because `surcharge` is tested before `reservation`. Primary actions that do exist — **Log in to continue**, **Browse costumes** — use `buttonVariants` default, which is `bg-primary`.

The composition is the shared account hero, the same `text-4xl`/`md:text-5xl` display title and stat chips as reservations and wishlist. The inbox under it is a generic master-detail: list, side panel, mark-all. Voice is specific. The information design is a template with theatrical labels.

Root layout loads Fraunces as `--font-display` and Plus Jakarta Sans as `--font-sans`. The design context names Host Grotesk and Source Sans 3. This page does not pick a second pair; the h1 inherits the site mismatch. Not scored as its own issue.

## Overall impression

A renter who already has cues gets a real board: newest first, unread weight and a coral "!", a sticky detail card from `lg` up, and a full timestamp. The theatrical frame is consistent with the rest of the account.

The board does not yet treat a booking update as something to catch and finish. Landing on `/notifications` with no query — the bell's "Open call board" path — sets `selectedNotification` to `items[0]` and the effect POSTs mark-read when that row is unread. The newest cue loses its unread mark as a side effect of looking. The detail then repeats title and message and stops. There is no control that opens Pay by house.

A failed first load is worse. The page has no error branch, so the renter sees unread 0, total 0, "Quiet house", and "All clear", plus a toast they can miss. That is an affirmative empty, not a blank.

Below `lg`, the detail card follows the entire list. Selection updates the query without scrolling. On a phone, the full booking message can sit under every other cue.

This was not viewed in a browser. Nothing above is a rendered frame.

## What's working

- **Signed out and empty are different doors.** The gate says the call board needs a sign-in and keeps `next=/notifications`. The empty inbox says what will arrive and offers **Browse costumes** in the coral primary button. Those two screens do not share a layout.
- **Unread, read, and active are three paints.** Unread is semibold plus `bg-muted/30` plus a coral "!". Read drops the weight and the wash. Active replaces the wash with `bg-brand-coral-soft/40`. Type tone follows the string: payment and surcharge go gold, reservation and delivery go coral.
- **The wide layout holds the open cue.** From `lg`, `NotificationDetailPanel` is `lg:sticky lg:top-24`, so the message stays put while the list grows. The loading skeleton uses the same two columns, so the board does not jump from a single stack into a split.

## Priority issues

### F1 · P0 — A failed load says the house is quiet

**What:** The fetch `catch` only fires `toast.error`. There is no error state. `items` stays at its initial `[]` on a first visit, `isLoading` becomes false, and the empty branch renders `NotificationsHero` with 0 and 0 plus "Quiet house" / "All clear" / "New reservation and payment updates will show up on your call board."

**Why:** A renter waiting on a booking update ("Reservation approved", "Costume delivered", "Supplemental payment requested") can read that as "nothing changed." The toast is the only contradiction, and it is not part of the page. Mark all read does the opposite: failure toasts and does not flip `is_read`.

**Fix:** Remember success vs failure. On failure, replace the empty panel with a sentence that the call board did not load and a Retry control that calls `myNotifications` again. Show "All clear" only after a successful empty array.

### F2 · P1 — Opening the board marks the newest cue read

**What:** `selectedNotification` is `items.find(id) || items[0]`. The list endpoint orders `created_at DESC`, and the page does not re-sort. An effect calls `markNotificationRead` whenever the selected row is unread. `handleViewAll` in the bell pushes `/notifications` with no query, so the newest row is the selection. A `notification` id that is missing or not a finite number also resolves to `items[0]`, while the address bar can still show the stale id. Both the effect and `handleSelect` swallow mark-read errors.

**Why:** The renter opened the board to see what is unread. The newest booking cue drops its "!", its semibold title, and its muted wash as soon as the POST returns, including when they never pressed that row. There is no undo and no toast if the POST fails, so the "!" can also lie in the other direction.

**Fix:** Select `items[0]` for display if you want a default, and POST read only from `handleSelect`. If the query id is absent from the list, do not fall through to a different id. On POST failure, toast and leave `is_read` false.

### F3 · P1 — The cue does not open the booking

**What:** `NotificationDetailPanel` renders the chip, relative time, "New cue" or "Cue details", the title, the message (or "No additional details were provided."), and a Received box from `fullNotificationDate`. No link. The model has no reservation id, payment id, or href. Account navigation to `/reservations` is in the navbar menu, not on this page.

**Why:** The renter's job ends at the reservation: approved, declined, out for delivery, costume delivered, supplemental payment requested. The panel restates the row. They have to remember Pay by house and open it themselves. "New cue" is also unstable: it renders only while `is_read` is false, and F2 clears that flag for the selected row.

**Fix:** For coral and gold types, add a text action **Review the reservation** to `/reservations`. When the API can carry a reservation id, point that action at the specific reservation. Until then, do not invent an id from the title.

### F4 · P1 — On a narrow screen the full message sits under the whole list

**What:** The loaded board is one grid that becomes two columns only at `lg`. DOM order is list, then `NotificationDetailPanel`. Sticky positioning is `lg:sticky` only. `handleSelect` calls `router.replace('/notifications?notification=${id}', { scroll: false })`.

**Why:** A renter on a phone taps a booking row, the row tints, and the body they need stays below every cue. Nothing moves the detail into view. The hero (`mb-10`, `py-8` / `sm:py-10`, display title up to `text-5xl`) pushes that list down before the first cue.

**Fix:** Below `lg`, put the selected cue above the list, or scroll the detail into view when the query id changes. Keep the sticky side panel for `lg` and up.

### F5 · P2 — Unread is a hidden "!" and the row has no designed focus

**What:** The unread mark is `aria-hidden`. `NotificationRow` is a `<button>` whose contents are the chip text, the time, the title, and the message. It does not set `aria-current`, `aria-pressed`, or a name that includes unread or selected. The button and **Mark all read** do not use the `focus-visible:ring` classes that `buttonVariants` applies to **Log in** and **Browse costumes**. Whether the browser outline still shows was not checked. Type chips are `text-[9px]` uppercase. Payment chips use `text-accent-foreground` on `bg-brand-gold-soft`. In `.dark`, those tokens are `oklch(0.17 0.02 30)` on `oklch(0.26 0.04 85)`. The file comment above `.dark .text-brand-ink` already says gold-soft chips must follow foreground in the dark theme. This chip does not. Contrast was not measured in a browser.

**Why:** A renter who cannot see the coral circle is not told which cue is new or which one is open. A renter in dark mode reading a payment or surcharge chip is the audience the token comment was written for, and the chip fights it. Nine-pixel tracked caps are a poor vehicle for "Reservation Fulfillment Updated".

**Fix:** Put "Unread" in the button name (visually hidden is enough) and `aria-current="true"` on the active row. Use the same focus ring as `buttonVariants`. Set payment-chip text to `text-foreground`. Raise the chip to at least the `text-[10px]` already used for eyebrows, or drop the chip and let the title carry the event.

## Persona red flags

### Renter, catching a booking update

Someone with a reservation in flight, opening the call board because the bell counted something new. Likely on a phone, between other things, needing to know whether the costume is approved, on the way, delivered, or waiting on a supplemental payment.

- The bell's **Open call board** lands on `/notifications` with no id. The newest row is selected and, if it was unread, marked read. They can lose the only signal that this was the new cue before they have compared it with older ones. Mark all read sits in the hero, with no undo, so a stray tap clears the rest.
- If the fetch fails, the page says "All clear" and "New reservation and payment updates will show up on your call board." That reads as "the booking is quiet," which is the opposite of a missed update. The error toast is not on the page.
- The detail repeats the title and message. "Costume delivered", "Out for delivery", "Reservation approved", and "Supplemental payment requested" do not get a **Review the reservation** action. The reservation is under the account menu, which this screen never names. They have to remember Pay by house.
- The chip beside those titles is the stored type, title-cased: "Reservation Fulfillment Updated", "Reservation Vendor Review", "Reservation Surcharge Requested". The useful words are already in the title. The chip asks them to translate.
- On a narrow viewport the full message is under the whole list, and selection does not scroll. The hero is a large display title before the first cue. The action they need is not in the thumb zone, because the action is not on the page.
- The unread "!" is hidden from assistive tech. The row button does not say unread or selected. In the dark theme, payment and surcharge chips use near-black `accent-foreground` on the dark gold wash.

## All findings

| ID | Heuristic | Severity | Finding |
|----|-----------|----------|---------|
| F1 | Error recovery, visibility | P0 | Failed first `myNotifications()` toasts and then renders the success empty: hero 0 / 0, "Quiet house", "All clear". No retry, no error flag. |
| F2 | Control, error prevention, visibility | P1 | Default selection is `items[0]` (API order `created_at DESC`). The effect POSTs mark-read for that unread row. Stale or non-numeric `notification` ids use the same fallback. Mark-read `catch` is empty in the effect and in `handleSelect`. |
| F3 | Recognition, help | P1 | Detail panel has no action. `Notification` has no reservation id or href. `/reservations` is only in the account menu. "New cue" disappears when `is_read` flips. |
| F4 | Aesthetic, control | P1 | Below `lg`, detail follows the full list. Sticky is `lg` only. `router.replace` passes `scroll: false`. Hero is `mb-10` with a display title up to `text-5xl`. |
| F5 | Recognition, consistency | P2 | Unread "!" is `aria-hidden`. Row button has no unread or current state in its name. Row and Mark all read lack the `focus-visible` ring used by `buttonVariants`. Not browser-tested. |
| F6 | Consistency, real world | P2 | Payment and surcharge chips use `text-accent-foreground` on `bg-brand-gold-soft`. Dark tokens are lightness 0.17 on 0.26. The globals comment says dark gold chips should use foreground. Chip type is `text-[9px]` uppercase, and the label is the raw type (`RESERVATION_FULFILLMENT_UPDATED` → "Reservation Fulfillment Updated"). |
| F7 | Flexibility | P2 | No unread filter, search, paging, or mark-unread. Every returned row is a full button in one list. No key moves between cues. |
| F8 | Consistency, recognition | P2 | Account dropdown and mobile drawer omit Notifications. No `aria-current` on the bell for this route. Document title stays "SnapCos - Premium Costume Rentals" because the page is a client component with no title. |
| F9 | Aesthetic, cognitive load | P2 | Hero repeats the job (eyebrow, display title, lede, unread, total, mark all). List header repeats the total as "All cues · {n} total". Empty shows 0/0 and "All clear". Four checklist failures: focus, hierarchy, one-at-a-time below `lg`, working memory. |
| F10 | Visibility | P3 | Skeleton has no accessible name and no `aria-busy`. Mark all read disables while `markingAll` but the label stays "Mark all read". Success of mark-all changes the count only; no confirmation. |
| F11 | Aesthetic | P3 | `hover:bg-muted/45` is on every row, including the active coral wash. Row titles are not clamped; messages are `line-clamp-2`. |
| F12 | Consistency | P3 | Bell empty copy is "Quiet house" / "You're fully up to date." Page empty copy is future tense and adds **Browse costumes**. Bell button says "Mark all"; page says "Mark all read". |
| F13 | Aesthetic | P3 | `NotificationDetailPanel`'s null state ("Select a cue" / "Pick from the call board") is unreachable from this page: the panel mounts only when `items.length > 0`, and the selection then falls through to `items[0]`. |
| F14 | Visibility | P3 | `.animate-fade-up` and the delay classes on the hero, empty panel, and list are not in a `prefers-reduced-motion` block. Other motions in `globals.css` are. |
| F15 | Consistency | P3 | Two `header` landmarks: sticky `navbar-shell` and `NotificationsHero`. The page content is not wrapped in `main`. The cue list is a `div` of buttons, not a list. |
| F16 | Consistency | — | Root fonts are Fraunces and Plus Jakarta Sans. Design context names Host Grotesk and Source Sans 3. Inherited from `layout.tsx`, not chosen on this page. |
| — | Match, control, recovery | — | Signed-out gate, empty next step, three-way unread/read/active paint, desktop sticky detail, and disabled mark-all at zero are the passes behind scores 2 and 3. |

## Questions skipped: delegated summary run
