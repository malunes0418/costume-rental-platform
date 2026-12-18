⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/vendor/reservations`
- Page: `apps/web/src/app/vendor/reservations/page.tsx` (H1: Reservations)
- Dialog body and list live in that file. One component import deep: `ReservationCostumePicker` (`apps/web/src/components/chat/ReservationCostumePicker.tsx`), plus `Button`, `Skeleton`, and `Dialog` from `components/ui`.
- Shell: `apps/web/src/app/vendor/layout.tsx`. Storefront navbar is hidden: `ConditionalNavbar` returns null for `/vendor` and `/vendor/*`. Approved houses get the vendor sidebar and a mobile top bar. Any other vendor status gets the slim “Vendor House” header and the same page body.
- Evidence is source only. Nothing below is a claim about a running screen, contrast ratio, focus ring, toast announcement, scroll position, or API payload.

## Design Health Score

Cognitive load is **high** (7 of 8 checklist items fail).

| Check | Result |
| --- | --- |
| Single focus | Fail. The review dialog asks for the next action in the same scroll as the renter card, a second copy of the dates, a `text-4xl`/`text-5xl` total, every costume, both fulfillment legs, every payment, the receipt pane, and (once fulfillment has started) six timeline cells. Message renter sits in the renter card. |
| Chunking | Fail. On `PENDING_VENDOR_REVIEW` the action band shows five controls at once: surcharge amount, surcharge note, Reject, Request Surcharge, Approve As Submitted. The timeline maps six statuses into `sm:grid-cols-4`. The approved sidebar lists seven links: Overview, Inventory, Messages, Reservations, Earnings, Subscription, Settings. |
| Grouping | Pass. Renter, rental window, costumes, outbound, return, and payments each sit in their own bordered block. |
| Visual hierarchy | Fail. Every row’s only action is the same coral Review button (`h-9` in the table, `h-10` full width on the card). Status is a `text-[9px]` pill. In the dialog the quoted total is the largest type, and the commit band is the last block inside `overflow-y-auto`. |
| One thing at a time | Fail. The review branch offers decline, a surcharge, and approve together. After “Manual dispatch instead” is opened, that Lalamove branch also shows Refresh quote, Confirm & book Lalamove, a file input, and Manual dispatch. |
| Minimal choices | Fail. The accept decision is those five controls, with Message renter and Open Receipt still in the dialog. The closed Lalamove branch stays at three (refresh, book once a quote exists, and the disclosure). |
| Working memory | Fail. Approve As Submitted, Reject, and Dispatch do not restate method, window, or place. `formatLocationSummary` prints label, street, barangay, and city, and leaves out `contact_name` and `phone_number` on `LocationSnapshot`. A `PICKUP` leg prints the fixed string “Atelier location”. |
| Progressive disclosure | Fail on the accept path. The surcharge amount and note render whenever status is `PENDING_VENDOR_REVIEW`. `selectedOutsideServiceArea` only toggles the orange warning. The Lalamove manual path does use `<details>`, and the costume picker opens only when `vendorPickerCostumes` returns more than one look. |

| # | Heuristic | Score | Findings that earn the next point |
| --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | F3, F4 → 3. A failed load must not render the empty board, and Needs you must include the statuses whose next action is Dispatch, Confirm Return, or Complete. |
| 2 | Match between system and real world | 2 | F5, F8 → 3. Say Outbound and Return, Morning window, and the garment. Stop titling rows with Payment # and a raw `service_type`. |
| 3 | User control and freedom | 2 | F2 → 3. A cancelable confirm before Reject, Reject Receipt, Waive Surcharge, and Confirm & book Lalamove. The dialog Close already exits the review. |
| 4 | Consistency and standards | 2 | F5, F7, F16 → 3. One status pill, `formatPeso` for the courier quote, and the same “needs a decision” cue on the card and the table. |
| 5 | Error prevention | 1 | F1, F2 → 2. Two commit buttons on review, surcharge behind its disclosure, Request Surcharge disabled until the amount is a positive number, and confirm on the irreversible clicks. |
| 6 | Recognition rather than recall | 2 | F5, F10 → 3. Put method, window, place, and phone in the action band, and bind labels to the amount, the note, and each file input. |
| 7 | Flexibility and efficiency of use | 1 | F4 → 2. Make the Needs you figure a filter. Bulk actions and shortcuts are the step after that. |
| 8 | Aesthetic and minimalist design | 2 | F1, F12 → 3. Drop the second date line, the repeated pills, and the hero total so the next action is the loudest thing in the dialog. |
| 9 | Help users recognize, diagnose, and recover from errors | 2 | F3 → 3. Keep “No reservations yet” for a load that returned an empty list. A rejected load keeps an error state. Mutation toasts already name the action in the fallback string. |
| 10 | Help and documentation | 2 | F6 → 3. One line on the current timeline step saying what the vendor does now. The long Next action paragraphs can shrink once that line exists. |
| **Total** | | **18/40** | **Poor** |

18/40 is 45%. Poor means a vendor can open a row and hit a status branch, and the accept decision, the board math, and the irreversible clicks need an overhaul before the queue is safe to work.

## Design specificity

**Ops table and a nested-card dialog, with the house palette applied on top.**

The shell matches `.impeccable.md`: cream `bg-card` sidebar, coral active nav, “House plan · Active” when approved, `bg-muted/40` page, `font-display` titles, `rounded-xl` surfaces, coral primary buttons with `shadow-coral`. The dialog header uses `.reservation-modal-header-glow`. The money block uses `.reservation-modal-finance` (coral-soft into gold-soft, full border, coral shadow). That is the brand wash, and it is doing the job of a hero metric: the largest type in the review is the quoted total.

The page’s own voice is generic. The eyebrow is “Orders” and the title is “Reservations”. Overview is “Front of house” and inventory is “Looks on the floor”. This board never shows a costume image. The list title is `items[0].Costume.name`, then “N items”. The detail rows are name, price label, and subtotal. Thumbnails exist only in `ReservationCostumePicker`, which opens after Message renter when more than one of this vendor’s looks is on the booking.

`DELIVERY_ONLY` is true, so `FULFILLMENT_METHOD_LABELS.PICKUP` is the word “Delivery”, while the same `PICKUP` branch still renders “Atelier location” and the timeline label “Ready for handoff”. The quote line prints `service_type` raw (`LalamoveServiceType` values include `MOTORCYCLE` and `TRUCK175`) even though `LALAMOVE_SERVICE_TYPE_LABELS` exists in `fulfillment.ts` and this page does not use it.

Display type on this route comes from the root layout: Fraunces for `--font-display`, Plus Jakarta Sans for `--font-sans`. The design context names Host Grotesk and Source Sans 3. That drift is sitewide.

Deterministic scan: not run. Live browser and overlay: not run.

## Overall impression

The page is a status machine with a board in front of it. Loading swaps in skeletons. An empty list explains that bookings will show up for payment review, approval, and delivery. The dialog’s bottom band changes with status: verify a receipt, approve or reject, wait on a surcharge, quote then book a courier, dispatch, wait for the renter, confirm a return, or complete. Success and failure toasts name the action (“Reservation approved.”, “Failed to dispatch reservation.”). That is a real operational structure.

The accept moment throws the structure away. Reject, Request Surcharge, and Approve As Submitted sit with an amount field and a note field, whether or not the address is outside the service area. Needs you ignores dispatch, return confirmation, and completion, which are the vendor’s later clicks, and a failed `listVendorReservations` still paints Total 0 and “No reservations yet”. The vendor is asked to hold the delivery plan in their head, then choose among five controls at the end of the scroll.

## What's working

- The receipt branch is two labeled buttons, Reject Receipt and Verify Payment, with the receipt (or a PayMongo explanation) above them. Book Lalamove renders only after `lalamoveQuote` is set. Manual dispatch stays inside `<details>`. One costume skips the picker and calls `openThread` directly.
- Delivery order blocks print driver name, driver phone, and “Track on Lalamove” when those fields are present. The waiting copy for `DELIVERY_SCHEDULED` and `WITH_RENTER` says who the vendor is waiting on, and links renter receipt or return proof when the URL is on the fulfillment record.
- Primary actions use coral, not a monochrome fill. The dialog exposes `DialogTitle` (the costume name), `DialogDescription`, and the shared Close control. The costume picker states why it is open: “This reservation includes more than one costume.”

## Priority issues

### F1 · P1 — Accepting a booking is five controls at once

**What:** For `PENDING_VENDOR_REVIEW`, the action band always renders the surcharge `<input>`, the note `<textarea>`, Reject, Request Surcharge, and Approve As Submitted. The outside-area warning is the only piece gated on `selectedOutsideServiceArea`. Message renter and Open Receipt stay elsewhere in the same dialog.

**Why:** That is five simultaneous choices before counting the links above. Decline, ask for more money, and accept-as-submitted are different outcomes. The amount field is present even when the page’s own warning does not apply.

**Fix:** Leave Reject and Approve As Submitted as the two commit buttons, with one line of method, window, and place beside them. Put amount, note, and Request Surcharge inside one disclosure, opened when `outside_service_area` is true and there is no pending adjustment.

### F2 · P1 — Reject, waive, and book-courier fire on the click

**What:** `handleReject`, `handlePaymentReview(..., "REJECTED")`, `handleWaiveSurcharge`, and `handleDispatch` (including the button labeled “Confirm & book Lalamove”) run from `onClick` with no confirm. `handleReject` sends the reservation id only. `handleRequestSurcharge` sends `surchargeAmount` with no check that it is a positive number. The amount input is free text, placeholder `0.00`.

**Why:** A mis-tap declines the booking, rejects the receipt, drops the surcharge, or books the courier. The renter-facing decline has no reason field on this screen. An empty surcharge string is a valid click.

**Fix:** Confirm Reject, Reject Receipt, Waive Surcharge, and Confirm & book Lalamove, naming the renter and the costume, and let that confirm be cancelled. Disable Request Surcharge until the amount parses as a positive number. Add a reason only on Reject.

### F3 · P1 — A failed load uses the empty board

**What:** `reservations` starts as `[]`. On catch, the page toasts `error.message` or “Failed to load reservations.” and `setLoading(false)`. The render then shows Total 0, Needs you 0, In motion 0, Closed 0, and the dashed empty state “No reservations yet”.

**Why:** The empty copy is a claim that nobody has booked. A vendor who misses the toast will treat a down API as an empty queue. The layout still mounts this body for a non-approved house, which is the session most likely to have that fetch fail.

**Fix:** Keep a distinct error state with the toast’s sentence and a retry. Reserve “No reservations yet” for a request that returned an empty list.

### F4 · P1 — “Needs you” skips the fulfill clicks, and every row is the same Review

**What:** `NEEDS_ATTENTION_STATUSES` is `PENDING_PAYMENT`, `PENDING_VENDOR_REVIEW`, and `AWAITING_SURCHARGE_PAYMENT`. `CONFIRMED` (Dispatch), `RETURN_PENDING` (Confirm Return Received), and `RETURNED` (Complete Rental) increment In motion. `CART`, `CANCELLED`, and `REJECTED_BY_VENDOR` increment Total only, so the four figures do not partition the list. The counts are a `<dl>`, not filters. There is no search and no sort. Every row’s button is coral Review. The “Needs review” suffix uses the same three statuses, and only on the `md` table.

**Why:** The board’s loud number is the payment-and-approval set. A costume that still has to leave the house, or come back, does not count as needing the vendor. Scanning for work means reading 9px pills down an unsorted list of identical primary buttons.

**Fix:** Count Confirmed, Return pending, and Returned in Needs you, or split a “Your move” count from “Waiting on the renter”. Include declined and cancelled in Closed, or show them as their own figure so the four numbers sum to Total. Make Needs you a filter that pins those rows. Use the coral button only on rows in that set; outline Review on the rest.

### F5 · P2 — The commit band does not carry the plan, and several labels are raw

**What:** The action block is the last child of the scrolling column (`min-h-0 flex-1 overflow-y-auto`). Its copy does not repeat outbound method, window, or address. Non-pickup places go through `formatLocationSummary`, which omits `contact_name` and `phone_number`. Pickup places render “Atelier location”. With `DELIVERY_ONLY` true, a `PICKUP` method is labeled “Delivery” and the timeline step is “Ready for handoff”. Windows render as “{date} - morning” (lowercased slot) or “{date} - timed window”, not `FULFILLMENT_WINDOW_LABELS`, and the end clock is dropped. Delivery orders render `{order.leg} leg` (`OUTBOUND` or `RETURN`). The quote uses `price_currency` plus `toLocaleString()`, and `service_type` raw, beside pesos from `formatPeso` everywhere else.

**Why:** The vendor approves or dispatches without the place and the phone in the action group. “OUTBOUND leg” and `TRUCK175` are system tokens. “Delivery” plus “Atelier location” on one card describe two different plans.

**Fix:** One line in the sticky action band: method, window (Morning / Afternoon / Evening, plus the clock range when the slot is null), place, contact name, phone. Map `leg` to Outbound and Return. Use `LALAMOVE_SERVICE_TYPE_LABELS` and `formatPeso` when the currency is PHP. Label a stored `PICKUP` as pickup, including when the rest of the product is delivery-only.

## Persona red flags

Persona: the boutique house owner in `.impeccable.md`, on this board to accept a booking, move it through delivery and return, and message the renter. Alex is the owner in a hurry with a full list. Sam is the same owner on the keyboard, or with a screen reader.

### Accepting

- Five controls in one band (F1): amount, note, Reject, Request Surcharge, Approve As Submitted. Alex has no faster path than opening each dialog. Sam gets one `<label>` (“Outside-area surcharge”) that wraps neither the input nor the textarea, and both fields set `outline-none`.
- The list title is the first costume name. Other looks are “N items” until the dialog, and the dialog’s costume rows have no image. The collection the brand wants at the center is a price.
- Header pills (`getVendorDecisionMeta` and `getReceiptStatusMeta`) repeat on the finance card. A review can show “Vendor Review” and “Ready for Vendor Review” together, both in the amber treatment.
- Reject has no reason and no confirm (F2). The rental-window card prints the start and end twice (short pattern, then the default pattern with the year).

### Fulfilling

- Needs you does not include Dispatch, Confirm Return Received, or Complete Rental (F4). Alex scans the amber count and walks past the bookings that still need a courier or a return check.
- “Confirm & book Lalamove” and “Manual dispatch” both call `handleDispatch(id, file?)`. The manual button is enabled with no file. The quote says “valid for a few minutes” and shows no clock from the quote object.
- Opening “Manual dispatch instead” puts five controls in that branch: Refresh quote, Confirm & book Lalamove (once a quote exists), the disclosure, the file input, and Manual dispatch. The file input has no `<label>`. The same unlabeled file input appears on the non-Lalamove dispatch branch and on Confirm Return Received.
- The timeline is six `<div>`s in a four-column grid, with no `aria-current` and no word for current, done, or upcoming. State is the fill: primary, emerald, or muted. Sam hears six labels and is not told which one is now.
- The phone on the location snapshot is not in the place line (F5). Email is on the renter card. Driver phone appears only later, on a delivery order that already has `driver_phone`.

### Messaging

- Message renter is an outline button in the renter card, above the costume list and far from the decision. It is rendered for every selected reservation.
- More than one costume from `collectReservationPickerCostumes(items, user.id)` opens a second dialog (`z-[210]`) over the review dialog (`z-[110]`). The picker is the first place those looks have thumbnails. Costumes whose owner id is some other user are left out of that list, so the picker can be shorter than the costume section Sam just read.
- Zero costumes after that filter toasts “No costumes on this reservation to message about.” The button that led there is still in the card.
- Picker images use `alt=""`, and the costume name is the button text. There is no second text button for cancel; close is the dialog’s “Close” control.

## All findings

Eighteen findings. The five priority issues are F1 through F5. F6, F7, and F10 are the next pass on the fulfill and message paths.

| ID | P | H | Where | What | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | P1 | 5, 8 | Review action band | Amount, note, Reject, Request Surcharge, and Approve As Submitted render together for every `PENDING_VENDOR_REVIEW`. The outside-area flag only adds a warning. | Two commit buttons. Surcharge fields behind one disclosure, open for an outside-area address with no pending adjustment. |
| F2 | P1 | 5, 3 | Reject, Reject Receipt, Waive Surcharge, Confirm & book Lalamove, Request Surcharge | One click. Reject sends the id only. Surcharge amount is unchecked free text. | Confirm the four irreversible actions. Disable Request Surcharge until the amount is a positive number. Ask for a reason on Reject. |
| F3 | P1 | 1, 9 | `fetchReservations` catch | A rejected load toasts and still renders zero counts plus “No reservations yet”. | Error state with retry. Empty copy only for an empty successful list. |
| F4 | P1 | 1, 7 | Header counts and row actions | Needs you omits Confirmed, Return pending, and Returned. Closed is `COMPLETED` only. Cart, cancelled, and declined sit in Total alone. Counts are not filters. Every row is coral Review. “Needs review” is desktop-only. | Count vendor moves separately from renter waits. Make the figures sum to Total. Filter from Needs you. Coral only on rows that need a click. |
| F5 | P2 | 2, 6 | Action band, place line, windows, delivery orders, quote | Plan and phone are not in the commit group. `PICKUP` can read as Delivery, Atelier location, and Ready for handoff at once. Windows drop the end clock. `leg` and `service_type` render raw. Quote money skips `formatPeso`. | Sticky band with method, window, place, contact, phone. Use the label maps. Format PHP like the rest of the page. |
| F6 | P2 | 1, 6, 8 | Operational timeline | Six steps, `sm:grid-cols-4`, plain divs, no `aria-current`, state only by fill color. | An ordered list, a “Now” on the current step, and a wrap that does not split the story after the fourth cell. |
| F7 | P2 | 4, 5 | Confirmed + Lalamove | “Confirm & book Lalamove” and “Manual dispatch” share `handleDispatch`. Manual stays enabled with no file. Opening the disclosure crosses four controls. | Pass an explicit manual-vs-courier choice. Keep manual collapsed, and say the photo is optional in the control, not only in the paragraph. |
| F8 | P2 | 2, 6 | Table title and costume rows | First costume name only. Detail rows have no image. Thumbnails start at the message picker. `pricingSummary.detail` (unused-day and extra-day) is never rendered. | Show the look on the row and in the dialog. Print the package detail line under the price label. |
| F9 | P2 | 4, 6 | Message renter, `ReservationCostumePicker` | Button is in the renter card for every status. A second dialog stacks on the review. Owner filter can shorten the list versus the costume section. Zero matches toast an error and leave the button in place. | Put Message next to the costume it concerns. If the filter returns none, hide the button. If it returns one, the page already skips the picker; keep that. |
| F10 | P2 | 6 | Surcharge fields and three file inputs | The surcharge label is not tied to either control. Both use `outline-none`. Dispatch, manual dispatch, and return file inputs have no label. | One label per control, `htmlFor` or wrapping, and a visible focus style that does not rely on the outline being removed. |
| F11 | P2 | 4 | `vendor/layout.tsx` approved nav and house chip | Seven uppercase links. The house chip is a `div` with a chevron and `aria-label`, not a button. | Group Subscription and Settings, or cap the primary set at five. Remove the chevron or make the chip the house menu. |
| F12 | P3 | 8 | Dialog header, finance card, rental window, receipt pane | Status pills repeat. Dates repeat. Quoted total is `text-4xl`/`text-5xl` on a gradient card. Empty and PayMongo receipt panes use `min-h-72`. “N bookings need a decision” repeats the Needs you count. | One pill, one date line, a total at the same size as the costume prices, and a short receipt placeholder when there is nothing to check. |
| F13 | P3 | 8 | Status pills and commit buttons | Pills are `text-[9px]` uppercase with widest tracking. Commit labels are `text-[10px]` in the same style, including “Approve As Submitted”. | Body-size status text. Reserve the tiny tracking for short eyebrows. |
| F14 | P3 | 1 | `actioningId` | Payment review stores the payment id; other handlers store the reservation id. Only the quote button and “Confirm & book Lalamove” change their label while busy. Other commits stay the same words at `disabled:opacity-40`. | Key in-flight state by action. Set the clicked button’s label to the pending verb. |
| F15 | P3 | 4 | Root layout fonts used here | `.impeccable.md` specifies Host Grotesk and Source Sans 3. The layout loads Fraunces and Plus Jakarta Sans. | Align the loaded families with the design context, sitewide. |
| F16 | P3 | 4 | Table vs `md:hidden` cards | Table button says Review and can append “Needs review”. Card button says Review reservation and has no needs-review line. | One label, and the same needs-you cue on both. |
| F17 | P3 | 4 | Review buttons and dialog Close | Table Review is `h-9` (36px). Card Review is `h-10` (40px). `DialogContent`’s Close icon is `h-4 w-4` with no minimum hit box. | At least 44px on Review, the commit buttons that are already `h-11`, and the Close control. |
| F18 | P3 | 1 | Loading return | The skeleton is a pulse `div` with no accessible name. The loading branch replaces the whole page, including an open dialog, only on the first user effect (`fetchReservations` itself does not set `loading` true). | A visually hidden “Loading reservations” on that branch. |

Questions skipped: delegated summary run
