⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/reservations`
- **Page:** `apps/web/src/app/reservations/page.tsx`
- **Shell:** `apps/web/src/app/layout.tsx`, `ConditionalNavbar` / `Navbar` (bag opens the same `openCart` this page calls)
- **Read one import deep:** `ReservationsHero`, `CartWorkflowActs`, `CollectionToolbar`, `SavedCartItem`, `ReservationsSidebar`, `ReservationsPageSkeleton`, `ActiveReservationCard`, `VendorCartSetupModal`, plus `cartHousePayState` / `getCartWorkflowStep` / `groupCartReservationsByVendor` in `apps/web/src/lib/cart.ts`
- **Lock (`.impeccable.md`):** saved cart is `SAVED CART` / `Pay by house` / `Pay {vendorName}`
- **Method:** static reading only. Click paths below are what the handlers call. Drawer contents, API bodies, and painted pixels were not observed.

Severity used below: **P0** wrong money or a false empty on this checkout, **P1** a likely mis-pay or lost work, **P2** status, wording, or access gap, **P3** polish.

## Design Health Score

| # | Heuristic | Score | What earns the next point |
|---|-----------|------:|---------------------------|
| 1 | Visibility of system status | 2 | A failed load must not look empty, the act marker must be per house, and awaiting-payment must stay visible while a cart is on the page (F4, F7, F8). |
| 2 | Match between system and the real world | 2 | One renter phrase for paying a house. Processor names leave the primary buttons (F9). |
| 3 | User control and freedom | 2 | Confirm or undo remove and cancel, and stop a refresh from re-checking every ready look (F2, F5). |
| 4 | Consistency and standards | 2 | Skeleton, empty-cart sidebar, and navbar bag use the same Pay by house wording as the loaded header (F9, F10, F16). |
| 5 | Error prevention | 1 | The subtotal count, the pesos, and the ids sent with Pay are the same set of looks (F1). |
| 6 | Recognition rather than recall | 2 | Each row shows its price, and the summary names the selected looks, the address, and whether delivery is an estimate (F6, F12). |
| 7 | Flexibility and efficiency of use | 2 | Each house has its own Pay action, so a later house does not depend on clearing an earlier one (F2). |
| 8 | Aesthetic and minimalist design | 3 | Page size and list/grid controls leave the paying view, or sit behind a quiet disclosure (F15). |
| 9 | Help users recognize, diagnose, and recover from errors | 2 | Failed load offers a retry, and date errors sit on the fields (F4, F11). |
| 10 | Help and documentation | 2 | The total states what Pay does next, and whether the delivery figure is a quote (F3). |

**Total: 20/40. Rating: Partial (needs work).** Mean 2.0 on the rubric’s 0–4 scale (2 = partial, notable gaps). Error prevention is the only 1. Nothing scores 4. The provided rubric file points score bands at `critique.md`, which was not in this run, so the rating is the mean of those 0–4 definitions, not a renamed band.

## Design specificity

The loaded saved-cart header matches the lock. The eyebrow string is `Saved cart` with `uppercase` and wide tracking, so the painted label is SAVED CART. The title is `Pay by house`. The primary button is `Pay {vendorName}` on `bg-primary` (`oklch(0.68 0.16 28)` in `globals.css`). The shell wash, gold Verified pill, and call-sheet copy on active bookings belong to this brand.

The type does not. `.impeccable.md` specifies Host Grotesk and Source Sans 3. `layout.tsx` binds `--font-display` to Fraunces and `--font-sans` to Plus Jakarta Sans, and `.font-display` uses those variables. The paying view therefore sets theatrical copy in a different face than the brief.

The lock also slips the moment the view is not the happy cart. The cart skeleton title is `Finish your bookings` and tells the renter to “pay in your cart.” The empty-cart sidebar says `Open cart to pay` and `Upload payment in cart`. The navbar bag is `Open cart` and calls `openCart()` with no house and no step.

## Overall impression

This is a house-grouped checkout wearing a catalog. Grouping looks by vendor, marking drafts, and putting one coral total on a card are the right bones for “pay once per house.” The bones do not protect the payment. `cartHousePayState` labels the subtotal with every look in the house and adds money only for the selected, complete ones. A refresh puts the checkmarks back on every ready look, and the summary pays whichever house is first in that set. A renter can do the careful thing — uncheck, switch house, trust the count — and the page will disagree.

Cognitive load on the paying view is high: 4 of 8 checklist items fail. Single focus fails because Pay by house, a catalog toolbar, per-look setup, and active bookings share one scroll. One-thing-at-a-time fails because the act list says Dates or Delivery while Pay is already live. Minimal choices fails because Pay, Complete booking details, select-all, remove, and Keep shopping compete, and settled bookings add PayMongo beside receipt upload. Working memory fails because row prices, off-page selections, and a saved delivery address are not on the summary. Grouping and a coral total do work. That is not enough for a charge.

## What's working

- The loaded header and the Pay button use the locked words, and the button is the coral primary, with Keep shopping as a ghost.
- A draft row says what is missing (`Still needed: rental dates and delivery details`). The house offers one `Complete booking details` action. The modal applies one address and one window pair to every costume from that vendor, and it blocks save when dates or a new address are absent.
- Signed-out copy sends the renter to `/login?next=/reservations`. The empty stage says to save costumes, then finish here, and links to browse. An active booking shows a peso figure, a call-sheet stage, and a named next step.

## Priority issues

### F1 — P0 — Subtotal counts the whole house and charges a subset

**What:** `cartHousePayState` sets `lookCount` to `groupItems.length` and `totals` to `housePayTotals` of the selected rows that already have dates and delivery. The summary prints `Subtotal ({lookCount} looks)` and, once any selected row is priced, the peso figures for that smaller set. `payableCount` is returned and never rendered. A house of four with one look still needing dates shows “1 look needs dates” on the card and “Subtotal (4 looks)” beside money for the three ready ones. Unchecking a ready look changes the pesos and leaves the count on the full house. The card’s “N selected for checkout” line appears only when the selection is partial, and it is not next to the money.

**Why:** This is the number a renter uses to decide to pay. The common mixed house (some looks ready, some not) is already a mismatch, before anyone touches a checkbox.

**Fix:** Label and sum the same list Pay will send. Print that count, name those looks, and say when other looks in the house are excluded. If the list is empty, keep the em dash and do not mention a look count that is not in the total.

### F2 — P1 — Pay follows the first house that still has a check

**What:** On every `reservations` update, an effect replaces `selectedCartIds` with every selectable cart id. Selectable means dates and delivery are present. `payByHouseTarget` then walks vendor groups in insertion order and keeps the first group that has any selected id. `Pay {vendorName}` calls `openCart` with that vendor id and those ids only. Other houses have no Pay button. Their checks sit unused until the earlier house is fully unchecked. Removing a row, saving booking details, or the refresh after load replaces `reservations` and checks every ready look again.

**Why:** Two houses is the point of “pay by house.” The default selection makes the summary stick to the first ready house. A renter who just finished the second house still sees Pay named for the first, and a reload undoes the unchecks that would have moved it.

**Fix:** Remember the renter’s checks across reloads. Put Pay on each house card, bound to that house’s selection. Keep the sticky summary in sync with the house whose card is in view, or with the last house the renter acted on.

### F3 — P1 — The Pay button does not pay

**What:** `Pay {vendorName}` calls `openCart({ vendorId, reservationIds, step: "UPLOAD" })`. It does not create a checkout on this page. The act list’s third step is “Pay house”; the id it maps to step 2, which this click requests, is `UPLOAD`, and the visible label of that step is “Delivery.” The summary has no sentence for what the click will do, whether the delivery line is final, or what happens to a pending PayMongo session. The setup modal tells a Lalamove renter that the return fee is re-quoted later. The summary still labels that figure “Delivery.”

**Why:** The locked label is a charge. The handler is a handoff into the cart overlay at a step the act list calls Delivery. A renter cannot tell commitment from navigation.

**Fix:** On this page, say the next step in the button (`Continue to delivery` or `Review and pay`, whichever the overlay actually is). Repeat the look names, the address, and “delivery quote” or “delivery fee” beside the total. State when money moves.

### F4 — P1 — A failed first load looks like an empty cart

**What:** The load `catch` toasts `Failed to load reservations` and sets `hasLoadedOnce`. It does not record an error flag. Initial `reservations` stays `[]`. After `isLoading` clears, the page renders the empty stage: “No reservations yet” and “Browse costumes.” A later refresh keeps the previous list, because the skeleton gate requires `!hasLoadedOnce`, and the `catch` does not clear state.

**Why:** The toast and the stage contradict each other. The stage invites the renter to browse as if the cart were truly empty.

**Fix:** Keep a load-error state with the toast’s sentence and a retry. Reserve the empty stage for a successful empty list.

### F5 — P1 — Remove and cancel commit immediately

**What:** `handleRemoveCartItem` DELETEs the reservation, drops it from local state, and toasts “Removed from saved cart.” The toast has no undo. `Cancel reservation` on a `PENDING_PAYMENT` card calls `cancelReservation` from the button click. Neither path asks for confirmation in these components. Cancel sits beside `Continue PayMongo checkout` when a pending PayMongo payment is on that booking.

**Why:** Remove throws away dates and delivery already entered. Cancel sits on a booking that can have an open checkout. Both are one tap, and the only recovery in the source is to start again.

**Fix:** Confirm both, name the look and the house, and offer undo on remove until the request finishes. On cancel, say whether an in-progress PayMongo session is left open. The API result of cancel was not read here; the gap is the missing confirm.

## Persona red flags for a renter paying by house

The renter is mid-task: several looks, possibly two houses, about to send money. They are impatient, often on a phone, and they will read a total literally.

- **Wrong count.** They uncheck one look, or leave one look undated, and the total still says the whole house. They pay believing every named look is in the figure (F1).
- **Wrong house.** They finish house two, scroll to the only Pay button, and it is still named for house one because house one still has checks. A refresh puts those checks back (F2).
- **Pay is not the charge.** They press Pay and the page hands them to the cart overlay at `UPLOAD`. The act list still shows an earlier step. Nothing on the summary says whether this click takes money (F3).
- **Phone.** Below `lg` the summary follows every vendor card. There is no bottom bar. `sticky top-24` applies only after they have reached the aside. Select-all and the house status chips are 10px uppercase (F15).
- **False empty.** A failed load tells them they have no reservations and offers Browse (F4).
- **One-tap loss.** Remove has no confirm. They lose a configured look. Cancel on a booking that still shows Continue PayMongo checkout is the same shape (F5).
- **Can’t check the math.** Rows omit the line price. Page size defaults to 8. Select-all and the total include looks on other pages. The summary does not list names (F6).
- **Unseen address.** If delivery defaults are already saved, the modal hides the address and says they apply automatically. The pay summary never repeats the address (F12).
- **Keyboard and reading.** The list/grid buttons have no accessible name. Receipt and return file inputs have no label. With a cart on the page the hero returns null, so the paying view has no `h1`. Completed workflow steps are a color change; the step number is `aria-hidden` (F14).

## All findings

| ID | Sev | Area | Finding |
|----|-----|------|---------|
| F1 | P0 | Error prevention | Subtotal look count is the whole vendor group. Pesos are `housePayTotals` of the selected complete rows only. `payableCount` is unused. |
| F2 | P1 | Error prevention, control | Selection resets to every ready id whenever `reservations` changes. The summary and Pay bind to the first house that still has a check. Later houses have no Pay control. |
| F3 | P1 | Status, reassurance | `Pay {vendorName}` calls `openCart` at step `UPLOAD`. The third act is “Pay house.” The summary does not say what the click commits to. Lalamove return fees are described as a re-quote in the modal and as “Delivery” in the summary. |
| F4 | P1 | Recovery, status | First-load failure toasts and then renders “No reservations yet.” |
| F5 | P1 | Error prevention | Remove and cancel fire on click. Remove’s toast has no undo. Cancel is offered while a pending PayMongo payment can still show Continue PayMongo checkout. |
| F6 | P1 | Recognition | `SavedCartItem` has no price. Default page size is 8. Select-all and the pay total include off-page rows. The summary does not name them. A reservation title is the first costume only. |
| F7 | P2 | Status | `getCartWorkflowStep` is the earliest gap among all cart rows. One undated look holds every house on “Dates” while Pay is enabled for a ready house. |
| F8 | P2 | Status | `ReservationsHero` returns null whenever a cart group exists, so the h1 and the awaiting-proof / ready chips unmount. `ReservationsSidebar` unmounts in that same case, taking “Upload proof” with it. Pending payment is still computed. |
| F9 | P2 | Consistency, real-world language | Empty-cart sidebar: “Upload payment in cart” and “one proof for your entire cart,” shown only when there is no cart, and it calls `openCart()` with no ids. Active cards: “Continue PayMongo checkout” or “Continue payment.” A surcharge offers “Pay with PayMongo” and “Upload supplemental proof” together, with no rule for which the house accepts. |
| F10 | P2 | Consistency, status | Cart skeleton heading is “Finish your bookings” / “pay in your cart,” and it still shows the Reservations hero. The loaded cart hides that hero. Skeleton variant `both` renders only active bookings. |
| F11 | P2 | Error prevention | Setup save checks that start and end exist. The end calendar does not reject a date before the start. The calendars do not disable past days. Failures are toasts, not field errors. |
| F12 | P2 | Recognition, reassurance | When the delivery profile is complete, the modal hides the address and applies saved defaults. The pay summary does not restate that address. |
| F13 | P2 | Consistency | In the list, a ready look’s title is the checkbox label and is not a costume link. The grid keeps the link. A draft title in the list is a link. |
| F14 | P2 | Accessibility | View-mode buttons are icon-only with `aria-pressed` and no name. Handoff and surcharge file inputs have no label. Workflow numbers are `aria-hidden`; complete vs upcoming is color. The paying view has no `h1`. |
| F15 | P2 | Mobile, hierarchy | Under `lg` the pay aside follows the full vendor list. No bottom pay bar. Catalog page-size and view controls sit on the checkout. Select-all and several status chips are 10px uppercase. Grid remove is `size-7`. |
| F16 | P3 | Consistency | Navbar bag calls `openCart()` with no house and no step, beside a page whose job is Pay by house. Reservations links in the account menu and the mobile drawer do not mark the current route. |
| F17 | P3 | Real-world language | Payment history can show a raw `paymongo_payment_id`. A house with no business name and no owner name falls back to `Vendor {id}`. Grid status badges are 9px. |
| F18 | P2 | Status | `groupCartReservationsByVendor` drops a cart row whose vendor id resolves to 0. The toolbar `total` and the navbar bag count still include it. No message explains the missing row. |
| F19 | P3 | Status | An admin session skips the skeleton (`role !== "ADMIN"` is required) and can paint “Unavailable” while `router.replace("/admin")` runs. |

## Questions skipped: delegated summary run.
