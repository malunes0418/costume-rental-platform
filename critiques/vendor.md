⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

Route `/vendor`. Page `apps/web/src/app/vendor/page.tsx`. Shell `apps/web/src/app/vendor/layout.tsx` inside the root layout. `ConditionalNavbar` returns null on `/vendor`, so the storefront navbar is not part of this screen.

The layout fetches `getVendorProfile()` and branches on `vendorStatus === "APPROVED"`. Approved renders the cream sidebar (`bg-card`), mobile top bar, and scrollable `main`. Every other status renders a header-only bar: logo to `/`, the label "Vendor House", a status pill, message button, and theme toggle. No sidebar.

The page fetches the profile, costumes, and reservations on its own and branches four ways: `NONE` → `ProspectOverview`, `PENDING` → `PendingOverview` plus `VendorApplicationPreviewDialog`, `REJECTED` → `RejectedOverview`, otherwise `ApprovedOverview`. A null profile is treated as `NONE`.

Locked overview copy, from `.impeccable.md`: eyebrow `HOUSE`, title `Front of house`, CTA `Add a look`. That string set appears only in `ApprovedOverview`.

Evidence is the source. Nothing was rendered, clicked, or measured in a browser. Detector CLI was not run.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | Approved lede always says the boutique is live; a failed fetch looks like a prospect or a real empty board; the layout skeleton is the approved console for every status. F2, F3, F11 → 3 |
| 2 | Match System / Real World | 3 | House language is fluent on the approved masthead and the pending backstage explanation. Header pills and the submission dialog print `NONE`, `PENDING`, or `REJECTED`, and a waiting house still gets a Live chip. F7, F8 → 4 |
| 3 | User Control and Freedom | 2 | Approved sidebar can leave for the storefront or log out. Pending, rejected, and prospect lose the console nav. The mobile drawer closes on a backdrop click only. F1, F6 → 3 |
| 4 | Consistency and Standards | 2 | Locked masthead exists on the approved return only. Pending uses a second hero and two coral links to the same inventory URL. "Add a look" does not open the add modal. F4, F17 → 3 |
| 5 | Error Prevention | 2 | The house chip shows a chevron and is not a control. The approved lede can promise a live house while the aside says publishing and reservations are blocked. F3, F9 → 3 |
| 6 | Recognition Rather Than Recall | 2 | Pending vendors must already know Settings and Subscription exist. Board rows and inventory cards do not expose a vendor action. F1, F18 → 3 |
| 7 | Flexibility and Efficiency | 2 | "View all" and the unread pill are the only accelerators. Adding a look takes a second screen. A board row is not a shortcut. F5, F17 → 3 |
| 8 | Aesthetic and Minimalist Design | 3 | One coral masthead, then chips, a board, an aside, and three looks. The pending hero repeats one job twice, and the approved lede repeats the chips. F4, F12 → 4 |
| 9 | Error Recovery | 1 | `Promise.allSettled` drops failures. Profile failure renders "Start application". List failure renders zeros and the empty sentences. F2 → 2 |
| 10 | Help and Documentation | 2 | Pending copy explains that drafts stay backstage. "Moderated" is undefined, review has no wait, and a rejection with no note ends at Resubmit. F13, F14 → 3 |
| **Total** | | **21/40** | **Acceptable** |

21/40 is 52.5%. The 20–27 band is Acceptable: the house frame is real, and the operational layer still needs work before both approval states feel trustworthy.

Cognitive load, from the rubric checklist:

Pending fails 2 of 8 (moderate). Single focus and visual hierarchy fail: "Prepare drafts" and "Open inventory" are both coral, both `href="/vendor/inventory"`, and the lower grid says the same job again. Chunking (3 chips), grouping, one waiting decision, on-page choices within 4, on-screen status, and the submission dialog as disclosure all hold.

Approved fails 4 of 8 (high). Single focus, visual hierarchy, one thing at a time, and minimal choices fail. The lede, three chips, a board, a next-step aside, and a showcase are all primary. When `canAcceptReservations` is true the sidebar lists 7 items: Overview, Inventory, Messages, Reservations, Earnings, Subscription, Settings. Chip count stays within 4, sections are grouped, the facts sit on the page, and the board and showcase cap at 3.

## Design specificity

**LLM assessment.** The approved masthead is written for this house: eyebrow House, title Front of house, coral pill CTA, gold draft chip, "Tonight's board", renter and dates. The pending waiting room uses the logo sparkle, coral/gold hero glow, and backstage wording ("In the wings", "Shape the wardrobe in private"). That part would not drop onto an unrelated admin product unchanged.

The operational body would. Stat chips, a two-column card pair, bordered rows inside a card, and a status rainbow (amber, emerald, sky, indigo, fuchsia, teal, orange) are generic rental admin. "From your inventory" mounts the storefront `CostumeCard` unchanged. The root layout binds `--font-display` to Fraunces and `--font-sans` to Plus Jakarta Sans. Host Grotesk and Source Sans 3, the faces named for this vendor surface, are not loaded under `apps/web`.

**Deterministic scan.** Skipped. This run did not execute `impeccable detect`.

**Visual overlays.** Skipped. No live page, no injection, no overlay.

## Overall impression

Approved front of house knows its name. The masthead matches the locked copy, counts come from the costume and reservation arrays, and the sidebar uses the coral active pill and the gold "House plan · Active" chip. Pending knows the emotional job: you are in review, drafts stay private, you can open what you submitted.

The screen then splits into two products. Anyone who is not approved loses the house navigation and reads a marketing hero whose eyebrow, title, and CTA are a different system. Anyone who is approved gets a dashboard that can say the boutique is live in the same view that says they cannot publish or accept reservations, and that turns their looks into public catalog cards. The biggest opportunity is one shell and one truthful status for every `vendorStatus`, with the locked masthead kept and the next action matching what that status is allowed to do.

Emotional shape: pending reassurance is the backstage paragraph, and the valley is a raw `PENDING` pill, an amber Live count, and no review clock. Approved peak is "Front of house" plus real counts. The valley is the payment aside contradicting that peak, then a board the vendor cannot open from the row.

## What's working

- **Approved masthead matches the lock.** Eyebrow `House` (uppercase tracking), title `Front of house`, CTA `Add a look` with the coral primary classes. The supporting line uses `counts.active` and the open-request count, not placeholder ratings.
- **Pending states the visibility rule.** "Drafts stay backstage. Customers only see published active listings after your house is approved." "View submission" opens `VendorApplicationPreviewDialog` on the profile already fetched, including the admin-only identity note.
- **Approved chrome matches the vendor pattern.** Sidebar is `bg-card`, nav is `rounded-xl` uppercase, the active item is `bg-primary`, and the plan chip says "House plan · Active" instead of the enum. The storefront navbar is suppressed for the whole `/vendor` tree.

## Priority issues

### F1 · P1 — Pending, rejected, and prospect lose the vendor nav

**What:** `isApprovedVendor` is `vendorStatus === "APPROVED"`. The sidebar, including Overview, Inventory, Subscription, and Settings, renders only in that branch. `BASE_NAV` is unused on the header-only return. Pending's page links are inventory (twice) and the submission dialog. Rejected's only page link is `/vendor/apply`. Prospect links to apply and subscription. Settings is absent from all three page returns.

**Why it matters:** A vendor waiting on review is told to rehearse drafts, then has no persistent way to reach inventory, plans, or payment settings. A rejected vendor whose note says to fix identity or payout details has a single exit, Resubmit. The design principle is that application, draft, live, and moderated states stay understandable. Hiding the map makes the pending state a landing page.

**Fix:** Keep the same sidebar for every authenticated vendor status. Limit Messages, Reservations, and Earnings with `canAcceptReservations`, as the approved branch already does. Label the header pill in words ("In review", "Needs another pass", "Not applied") and keep Inventory and Settings visible while the application is pending.

### F2 · P1 — A failed load masquerades as another house state

**What:** The page `useEffect` uses `Promise.allSettled` and never stores an error. If `getVendorProfile()` rejects, `profile` stays null, `vendorStatus` becomes `"NONE"`, and the render is `ProspectOverview` ("Start application", "View plans"). If costumes or reservations reject, state is set to `[]`. Approved then shows zero chips and the sentences "No reservations on the board tonight." and "No looks in inventory yet." The layout fetches the profile separately and can paint the approved sidebar while the page paints the prospect hero, or the reverse.

**Why it matters:** The vendor cannot tell a failure from an empty house or from never having applied. The recovery offered is the wrong task. Support would hear "the site asked me to apply again."

**Fix:** Track profile, costume, and reservation failures separately. On profile failure, keep the last shell and show a retry in the page, not `ProspectOverview`. On list failure, say which load failed and retry that request. Leave zeros for a fulfilled empty array only.

### F3 · P1 — "Your boutique is live" ignores the payment block

**What:** `ApprovedOverview` always renders "Your boutique is live. {counts.active} looks on the floor, {openRequests} requests waiting." `needsPayment` is `blockingReasons` containing `PAYMENT_DETAILS_REQUIRED`. In that case the aside title is "Add payment details" and the copy says an active payment method is required before publishing or accepting reservations. The sidebar adds Messages, Reservations, and Earnings only when `canAcceptReservations` is true. The page still renders the open-request chip, Tonight's board, and `href="/vendor/reservations"` without reading that flag.

**Why it matters:** The peak of the page and the next step disagree. A house that cannot accept reservations still looks operational, and the nav and the board disagree about whether Reservations exists.

**Fix:** Drive the lede from `canPublish` and `canAcceptReservations`. When payment blocks the house, make that the masthead status and the only coral CTA. Render the board and the reservations link only when `canAcceptReservations` is true.

### F4 · P2 — Pending replaces the locked overview copy and doubles the primary

**What:** `PendingOverview` eyebrow is "Vendor House · In the wings". The title is "{storeName} is under review." Actions are "Prepare drafts" and "View submission", then a second coral button "Open inventory". Both inventory controls use `href="/vendor/inventory"`. Prospect ("Vendor House · Opening", "Start application") and rejected ("Vendor House · Second take", "Resubmit application") use the same alternate hero. `ApprovedOverview` is the only return with eyebrow House, title Front of house, and CTA Add a look.

**Why it matters:** Two overview dialects means the vendor relearns the front door when approval lands. On the pending view the coral weight is split across one destination, so the primary action is not singular.

**Fix:** Use the locked masthead on the pending return: eyebrow House, title Front of house, one coral CTA Add a look to the draft composer. Put "In review" in the status chip and keep the backstage explanation under it. Leave "View submission" as the bordered secondary.

### F18 · P2 — Inventory showcase is the public catalog card

**What:** Approved "From your inventory" maps the first three `costumes` into `CostumeCard` with `showOwnBadge={false}`. The card's image, arrow, and title all `href` to `/costumes/${costume.id}`. The title link is `tabIndex={-1}` and `aria-hidden`. With `showOwnBadge` false, `WishlistButton` renders unless `owner_id === user.id`. Empty copy is "No looks in inventory yet." with no action in that section. Board rows are a separate gap (F5): they are not links either.

**Why it matters:** From "your inventory" the vendor is sent to the storefront detail route, not the listing they manage. A missing `owner_id` leaves a wishlist control on their own look. The empty line does not continue the Add a look task.

**Fix:** Use the vendor inventory card, linking to the editor for that id. Hide wishlist on this surface always. Point the empty state at the same add action as the masthead.

## Persona red flags

### Pending vendor

Primary action in this state: leave a private draft while review is open.

The header pill text is the enum `PENDING`, while the hero says "In the wings" and the dialog later prints `PENDING` again as a display title (`VendorApplicationPreview`). Three wordings for one status. The Live chip is amber and shows `counts.active` even though the body says customers see nothing until approval. Moderated adds `HIDDEN` and `FLAGGED` with no definition. There is no submitted date and no expected wait on the page; the date exists only after opening the dialog.

Wayfinding fails the rehearsal task the moment they leave this URL. The header has no Inventory, Settings, or Subscription. Both coral buttons go to the inventory index, where Add a look is a different control (`AddCostumeModal`, F17). "View submission" is the one control that matches the moment, and it is the secondary button.

### Approved vendor

Primary action: see whether the house needs a decision, then add or update a look.

The locked masthead is the right start, and the sidebar names the sections. The lede still says the boutique is live when `needsPayment` is true, and the aside then says publishing and accepting are blocked (F3). "Add a look" navigates to `/vendor/inventory` and does not open the modal that uses that same label (F17). Tonight's board shows costume, renter, dates, and a status pill, and the row has no link (F5). The showcase leaves the console for `/costumes/:id` (F18).

On a phone the menu button is `size-9` (36px) in the top bar, and the drawer in this file has no Escape handler and no dialog role (F6). Seven sidebar destinations sit in one list when reservations are enabled. The unread count is a chip in the stat row and a badge on Messages, from the same `inbox` reduce.

## All findings

| ID | P | H | Where | What | Fix |
|----|---|---|--------|------|-----|
| F1 | P1 | 3 | `vendor/layout.tsx` header-only return | Sidebar and `BASE_NAV` render only when `vendorStatus === "APPROVED"`. Pending, rejected, and prospect have no Inventory, Subscription, or Settings in chrome. | Use one sidebar for every vendor status. Gate Messages, Reservations, and Earnings on `canAcceptReservations`. |
| F2 | P1 | 9 | `vendor/page.tsx` `useEffect` | Rejected profile fetch falls through to `vendorStatus` `"NONE"` and `ProspectOverview`. Rejected list fetches become `[]` and the empty copy. Layout and page each call `getVendorProfile()`. | Store a failure per request. Retry in place. Render prospect only when the profile fetch succeeds with `NONE`. |
| F3 | P1 | 1 | `ApprovedOverview` lede, aside, board | Lede always says "Your boutique is live." Payment block copy says publishing and accepting are locked. Board and `/vendor/reservations` render even when the sidebar omits Reservations because `canAcceptReservations` is false. | Bind the lede, the board, and the reservations link to `canPublish` / `canAcceptReservations`. One coral CTA for the blocking reason. |
| F4 | P2 | 4 | `PendingOverview` header; also prospect and rejected heroes | Pending eyebrow "Vendor House · In the wings", title "{storeName} is under review.", CTAs "Prepare drafts" and "Open inventory", both to `/vendor/inventory`. Locked House / Front of house / Add a look is approved-only. | Put the locked masthead on the pending overview. One coral Add a look. "View submission" stays secondary. "In review" lives in the status chip. |
| F5 | P2 | 7 | Tonight's board | Each reservation is a non-interactive `li`. The only exit is "View all reservations →". The row uses `items[0]` for the name and the thumb. | Make the row a link to that reservation. Name extra pieces when `items.length > 1`. |
| F6 | P2 | 3 | Approved mobile drawer | Backdrop is a `div` with `onClick`. This file has no Escape handler, no `role="dialog"`, and no focus move. The menu button is `size-9`. | Build the drawer as a dialog: labelled button at least 44px, focus trap, Escape and backdrop close, restore focus. |
| F7 | P2 | 2 | Layout status pill; `VendorApplicationPreview` | Non-approved chrome prints `vendorStatus` (`NONE`, `PENDING`, `REJECTED`). The dialog shows the same enum as the status heading. Approved chrome says "House plan · Active" instead. | Map each status to house language in the pill and in the dialog. |
| F8 | P2 | 2 | `PendingOverview` chips; `ProspectOverview` chips | Pending shows Drafts, Live (amber), and Moderated. Moderated is `HIDDEN` plus `FLAGGED`. Prospect puts the words Apply, Drafts, and Live into the numeric `StatChip`. | On pending, show drafts and a single "In review" status. Drop Live until the house can publish. Keep stat chips for counts. |
| F9 | P3 | 5 | Sidebar house chip | The chip is a `div` with `ChevronDownIcon` and `aria-label={`House: ${storeName}`}. No button and no menu in this file. | Remove the chevron until a switcher exists. If the name is static, do not paint a disclosure icon. |
| F10 | P3 | 8 | Board `li`; `.vendor-stat-chip:hover` | Board rows are `rounded-xl border bg-card` inside a `rounded-2xl border bg-card` section. Stat chips translate and gain a shadow on hover and are not controls. | Flatten the row to a divider list. Reserve the hover lift for links and buttons. |
| F11 | P2 | 1 | Layout loading return; page loading return | Layout skeleton is the approved sidebar, four chips, and four catalog cards for every status. After it clears, the page mounts a second skeleton of three bars. | Share one profile load. Skeleton the header-only shell until status is known, then skeleton the branch that will render. |
| F12 | P3 | 8 | Approved lede, chips, aside | The lede repeats live count and open requests, which the chips repeat. Unread is a chip and a Messages badge from the same inbox sum. The payment and proof asides append "Keep your best pieces live." | Keep the counts in the chips. Leave the lede for house status. Delete the extra sentence under an urgent next step. |
| F13 | P2 | 10 | `RejectedOverview` | The review note block renders only when `reviewNote` is set. With no note, the page is the hero and "Resubmit application". | Always show a review panel. If the note is missing, say what to check (identity document, boutique details) and link to the application. |
| F14 | P3 | 10 | Pending chips and hero | "Moderated" has no inline meaning. The pending page has no submitted time and no review expectation; the date is inside the dialog. | Define moderated as hidden or flagged. Show the submission date and what happens next beside "In review". |
| F15 | P3 | 1 | Prospect, pending, rejected motion | Those branches use `animate-fade-up` (opacity 0, 18px) and default `Sparkle` (`animate-sparkle`). The `prefers-reduced-motion` blocks in `globals.css` do not name those classes. Approved does not use the entrance. | Under reduced motion, disable `animate-fade-up*` and `animate-sparkle`. |
| F16 | P3 | 4 | Hero button rows | Coral CTAs are `rounded-md`. The paired secondary buttons are `rounded-xl`. | Use one radius for both buttons in a row. |
| F17 | P2 | 4 | Approved "Add a look"; inventory header | Overview CTA is `href="/vendor/inventory"`. Inventory's "Add a look" is `AddCostumeModal` (`triggerLabel="Add a look"`). | On the overview, open the same add flow, or land on inventory with that flow already open. |
| F18 | P2 | 6 | "From your inventory" | `CostumeCard` links to `/costumes/:id`. `showOwnBadge={false}` leaves `WishlistButton` unless `owner_id` matches the user. Empty line has no CTA. | Link to the vendor editor. Do not mount the wishlist control. Empty state uses Add a look. |
| F19 | P2 | 4 | Root `layout.tsx` fonts, used by this page | `--font-display` is Fraunces and `--font-sans` is Plus Jakarta Sans. The vendor page uses `font-display` for titles and the default sans for body. Host Grotesk and Source Sans 3 are not loaded in `apps/web`. | Load the locked pairing and bind the two variables. This page picks them up through the existing classes. |
| F20 | P3 | 8 | Approved empty copy | Board empty string is "No reservations on the board tonight." Showcase empty string is "No looks in inventory yet." | In the empty region, restate the one allowed next action (add a look, or the payment block when that is the blocker). |
| F21 | P3 | 4 | `getReservationStatusMeta` pills on the board | Status pills use amber, emerald, sky, indigo, fuchsia, teal, orange, and destructive, with a text label on each. Vendor KPI chips in the design context are coral, gold-soft, and default. | Keep the text label. Tint vendor-board statuses with coral, gold, and ink instead of a separate hue per status. |
| F22 | P3 | 8 | Eyebrows, pills, "View all" links | Labels are `text-[10px]` or `text-[9px]` with `tracking-widest` / `tracking-[0.28em]`. | Set eyebrows and status labels at 12px. Keep uppercase for short words only. |
| F23 | P3 | 8 | Submission dialog overlay | `DialogOverlay` uses `bg-black/80`. The pending "View submission" path mounts that dialog. | Tint the scrim with curtain ink (`--brand-ink`) rather than pure black. |
| F24 | P3 | 6 | Board thumbnail | `costumeImageUrl` reads only the vendor costume list. It does not read `items[0].Costume.CostumeImages` when the id is missing from that list. | Fall back to the reservation item's images, then the placeholder icon. |

Questions skipped: delegated summary run
