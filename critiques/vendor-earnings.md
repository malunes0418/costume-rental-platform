⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/vendor/earnings`
- **Page:** `apps/web/src/app/vendor/earnings/page.tsx` (`VendorEarningsPage`)
- **Layout:** `apps/web/src/app/vendor/layout.tsx`. Approved vendors get the house sidebar and a mobile house bar. `ConditionalNavbar` returns null for `/vendor` and `/vendor/*`, so the storefront navbar is not rendered.
- **Data the page actually reads:** `listVendorReservations()` (`GET /api/vendors/reservations`) and `getPlatformFeeRate()` (`GET /api/account/platform-settings`). It does not read payout entries, payment rows, or the vendor profile.
- **Context:** `.impeccable.md`. Vendor job: a boutique house checking operational state. This critique walks the job "what will I be paid?"
- **Method:** source read only. Detect CLI skipped. Live browser skipped. No dev server. No live amounts. Figures below are formulas in the file, not observed balances.

## Design Health Score

All 10 heuristics apply. `n/a` is excluded from the total; none are excluded here. Bands use the same cut points as a 0–40 scale, applied to the percentage of applicable points: 90%+ Excellent, 70–89% Good, 50–69% Acceptable, 30–49% Poor, under 30% Critical.

| # | Heuristic | Score | Why this score | Finding that earns the next point |
|---|-----------|-------|----------------|-----------------------------------|
| 1 | Visibility of system status | 2/4 | The page skeleton mirrors the header, counts, three cards, and ledger. Row status uses `getReservationStatusMeta` text. A reservation fetch that throws, a non-approved deny, and a fee-rate miss do not get their own status. | F1 plus F3: a failed load must not look like a zero ledger, and a fallback fee must not look like the live rate. |
| 2 | Match between system and the real world | 2/4 | Pesos and "platform fee" are vendor language. "Cleared take", "In motion", "Paused", and "On ledger" are not. The amber card's number is not a surcharge. | F2: label that number as the booking base, with the fee called out as not applied. |
| 3 | User control and freedom | 3/4 | "Open reservations", "Payment details", the empty-state inventory link, and the sidebar are real exits. Nothing on this page is destructive. A failed load has no retry. | F1: a retry on the earnings request, so the empty story is not the only door. |
| 4 | Consistency and standards | 2/4 | Shell, coral CTA, `rounded-xl`, and the settings title "Payment details" match the vendor area. The same bucket has two names, and the fee is applied on two cards and every row, then skipped on the third card. | F5: one name per bucket, and the same fee sentence on every money figure. |
| 5 | Error prevention | 2/4 | There is no form to submit. The labels still let a vendor add up coral "Net" cells, or read the amber total as money waiting on a surcharge. | F2 and F4: say which rows are not payable, and show cents the same way on every money cell. |
| 6 | Recognition rather than recall | 2/4 | The fee percent is repeated when there is activity. Which statuses sit in which card is not on the screen. Multi-look bookings show one costume name. | F4 and F6: print the status set under each card, and name every look on the row. |
| 7 | Flexibility and efficiency of use | 1/4 | The ledger is the full non-cart list, with no filter, sort, search, export, or row link. | F7: bucket filters and a link through to the reservation. |
| 8 | Aesthetic and minimalist design | 2/4 | No stripe borders, no gradient text, no extra illustration. Four header counts repeat the cards, and three equal hero numbers compete. | F8: one primary "what you will be paid" figure; demote the other two. |
| 9 | Help users recognize, diagnose, and recover from errors | 1/4 | The `catch` is empty. `reservations` stays `[]`, so the designed empty state is the error state. Settings, by contrast, toasts "Failed to load payment settings." | F1: an error with retry, and leave "No earnings yet" for a real empty list. This is the point that changes the rating. |
| 10 | Help and documentation | 2/4 | The closing note points at reservations and settings and is task-shaped. It does not define the three numbers, and it sits under the ledger. | F3: one line at each card — current fee estimate, not a released payout. |

**Total: 19/40 (47.5%) — Poor**

The next point is F1 on heuristic 9 (1→2). That is 20/40 (50%), which is the floor of Acceptable. F1 does not raise heuristic 1 by itself: payout status and the silent fee fallback (F3) would still be open.

Cognitive load checklist, for a vendor answering "what will I be paid?":

| Check | Result | Reason |
|-------|--------|--------|
| Single focus | Fail | Three equal money cards, four counts, two CTAs, and a 9-column ledger answer different questions at once. |
| Chunking | Fail | The three cards are a group of three. The ledger header is nine columns with no subtotal row. |
| Grouping | Pass | Header, card row, ledger, and note are separate blocks. |
| Visual hierarchy | Fail | Cards share one size. Coral is on the in-fulfillment number (`text-primary`), not on cleared. |
| One thing at a time | Fail | Counts, two net formulas, one gross formula, and per-row nets have to be reconciled together. |
| Minimal choices | Pass | Header actions are two links. The empty state has one CTA. |
| Working memory | Fail | "In motion" must be mapped to "In fulfillment". Bucket membership is not listed. `On ledger` can exceed the three counts with no name for the gap. |
| Progressive disclosure | Fail | Base, surcharge, gross, fee, and net are always on. The only explanation is a percent, after the numbers. |

**6 failed checks — high extraneous load.** The rental lifecycle is inherent. The extra load is three unlabeled formulas plus a ledger that repeats take-home styling on rows the cards exclude.

## Design specificity

`.impeccable.md` asks the vendor workspace to feel theatrical, playful, premium, and trustworthy, with coral, gold, and curtain black. Overview is eyebrow **HOUSE** / **Front of house**. Inventory is **COLLECTION** / **Looks on the floor**. KPI chips are `rounded-xl` with coral, gold-soft, or card tones. The brief says to avoid flat admin-card grids and generic SaaS filler. Vendor state (application, draft, live, moderated) should look distinct.

This page uses the shared vendor mechanics: `font-display` title, 10px uppercase eyebrow, coral pill (`bg-primary`, `shadow-coral`, `hover-snap`), `rounded-xl border bg-card`, and the layout's `bg-muted/40` main. "Payment details" matches the settings `h1`.

The composition does not. Eyebrow **Finance** and title **Earnings** are generic. The summary is three equal metric cards (big number, small label, one supporting line), which is the admin pattern the brief sets aside. Gold-soft is unused. The amber card is raw Tailwind amber (`border-amber-400/40`, `bg-amber-50/50`), not a house token. Nothing in the header says whose house, which plan, or whether payout is held.

Root layout loads Fraunces as `--font-display` and Plus Jakarta Sans as `--font-sans`. The design context names Host Grotesk and Source Sans 3. This page inherits that site-level pair; it does not pick a second face of its own. Not scored as its own issue.

## Overall impression

A vendor opening Earnings gets a loading skeleton, then three large pesos and a booking ledger. Cleared and in-fulfillment are nets: `(total_price + PAID adjustments) × (1 − current platform fee)`. The amber figure is a different formula: the sum of `total_price` on `AWAITING_SURCHARGE_PAYMENT`, with no fee subtracted and paid adjustments left out. The ledger then shows a coral net for every reservation the API returns.

`GET /api/vendors/reservations` is limited to approved vendors and drops `CART` only. Pending payment, vendor review, cancelled, and declined rows are eligible for that list. They are in none of the three cards. They still render Base, Surcharge, Gross, Fee, and Net.

"Cleared revenue" is `status === "COMPLETED"` in the client memo. Admin payout entries (`PayoutService`) store their own `fee_rate`, `net_amount`, and status (`AVAILABLE`, `HELD`, `INCLUDED_IN_PAYOUT`, `PAID`) for completed reservations. This page never reads those entries, so the word "cleared" is a reservation status, not a payout state.

If `listVendorReservations()` throws, or `ensureApprovedVendor` denies the call, the `catch` is empty and the page renders "No earnings yet". If only the fee request fails, `.catch` on that call substitutes `DEFAULT_PLATFORM_FEE_RATE` (`0.1`) and the card still says "Net after a 10% platform fee".

This was not viewed in a browser. Behavior above is what the source does.

## What's working

- **The wait has the page's shape.** The page skeleton is an eyebrow, a title, a line, three count bars, three cards, and a ledger block, inside the same `max-w-[1200px] px-6` column as the loaded view.
- **A real empty list is designed.** `reservations.length === 0` after a successful load shows "No earnings yet", a short next step, and a coral **Open inventory** link. When the list is non-empty, the ledger repeats "Net = gross minus {percent}% platform fee".
- **Status is not color alone.** Chips use `getReservationStatusMeta` labels ("Completed", "Surcharge Requested", "Cancelled", "Declined", and the rest). The paused count turns amber only when it is above zero, and the word "Paused" stays. The storefront navbar is absent on this route.

## Priority issues

### F1 — P0 — A failed load uses the empty-earnings story

**What:** The effect's `catch` does nothing. `reservations` stays `[]`, `loading` becomes false, and the page takes the `!hasActivity` branch: three zero cards plus "No earnings yet" and **Open inventory**. `GET /api/vendors/reservations` is behind `ensureApprovedVendor`. A pending, rejected, or otherwise non-approved session is denied. The vendor layout still renders `children` for those statuses (the slim "Vendor House" header). The same empty story covers a network failure for an approved house.

**Why:** The job is to learn what will be paid. A zero that means "the request did not succeed" is a false payable amount. The inventory CTA tells them to go list costumes.

**Fix:** Keep "No earnings yet" for a resolved empty list. On a thrown reservation request, or a 401/403, show that the ledger did not load, with retry. Do not render ₱0 nets on that path.

### F2 — P0 — "Awaiting surcharge" is the booking base, not the surcharge, and it is not net

**What:** `awaitingGross` sums `Number(reservation.total_price)` for `status === "AWAITING_SURCHARGE_PAYMENT"`. It does not add adjustments, and it does not multiply by `(1 − platformFeeRate)`. Cleared and in-fulfillment both use `grossTotal` (base + adjustments whose `status === "PAID"`) and then the fee. The amber card's label is "Awaiting surcharge". The line under it counts reservations "paused until supplemental payment clears." Adjustment statuses in the model are `PENDING`, `PAID`, `WAIVED`, and `REJECTED`. The unpaid surcharge amount is not the number on the card. Paid surcharges already on that reservation are omitted from the card and, because this status is outside `ACTIVE_VENDOR_EARNING_STATUSES`, omitted from the other two cards as well. The ledger row still adds those paid adjustments into gross and net.

**Why:** A vendor checking what they will be paid can treat the warning total as the supplemental amount, or as take-home. It is neither.

**Fix:** Put the unpaid surcharge (pending adjustment amount) on that card, or label the current sum as the booking base before the fee. State that the fee is not applied. Keep paid surcharges in one bucket only, and use that same gross on the card and the row.

### F3 — P1 — The fee line describes a live estimate, and "cleared" is not a payout

**What:** Cleared net is `totalRevenueGross * (1 - platformFeeRate)` with the rate from this request. `PayoutService.syncEligibleEntries` writes `fee_rate` and `net_amount` onto a `VendorEarningEntry` when a reservation is `COMPLETED`, then tracks `AVAILABLE`, `HELD`, `INCLUDED_IN_PAYOUT`, and `PAID`. None of those words appear on this page. If `getPlatformFeeRate()` rejects, the inner `.catch` supplies `0.1` and the copy still reads as the house fee. The printed percent is `Math.round(platformFeeRate * 100)`. Admin settings display the rate with `Math.round(rate * 10000) / 100`. A non-integer percent would be labeled as a different rate than the one multiplied through. `formatPeso` drops decimals on integers and keeps them otherwise, so one ledger can mix `₱20` and `₱13.68`. Admin payouts call `formatPeso(n, 2)`.

**Why:** "Net after a N% platform fee" is the only fee explanation. It does not say the rate is the current setting, that a failed settings read became 10%, or that completed money may still be held or unpaid.

**Fix:** Name the figure as an estimate at the current fee, and show a distinct state when the rate did not load. If payout status is in scope for this page, show held / available / in payout / paid from the earning entry, using the stored fee. Print money with two decimals on this surface.

### F4 — P1 — Every ledger row wears a take-home net

**What:** For each reservation, including statuses outside the three cards, the table computes `fee = gross * platformFeeRate` and `net = gross - fee`, and paints net with `font-semibold text-primary`. The API excludes `CART` and includes the other reservation statuses. Header counts are Cleared (`COMPLETED`), In motion (`CONFIRMED`, `DELIVERY_SCHEDULED`, `WITH_RENTER`, `RETURN_PENDING`, `RETURNED`), Paused (`AWAITING_SURCHARGE_PAYMENT`), and On ledger (all rows). The first three can add up to less than On ledger. Nothing names the remainder. `payments` is on the payload and unused, so payment verification state is not on the row.

**Why:** The natural check is to scan the coral column. Cancelled, declined, awaiting payment, and vendor-review rows contribute to that scan and to none of the payable cards.

**Fix:** Show a net only for statuses that are in a payable or in-fulfillment bucket. For the others, show the status and an em dash, or a plain "Not in this payout" label. Add the missing count so On ledger has a visible remainder.

### F5 — P2 — The true empty state still teaches the wrong gate, under three zero cards

**What:** Cards render even when `hasActivity` is false. Cleared still says "Net after a {percent}% platform fee · from 0 completed orders". The dashed block says "When renters book your costumes and clear review, cleared and pending earnings appear here." The list is not gated on review. Any non-cart reservation from the API fills the ledger, including `PENDING_PAYMENT` and `PENDING_VENDOR_REVIEW`.

**Why:** An honest zero should say there are no bookings on the ledger yet. "Clear review" describes a step the page does not use. The zero cards repeat a fee story with nothing to fee.

**Fix:** On a resolved empty list, lead with the dashed state and one CTA. Drop the fee sentence until there is a booking. Say that bookings show up here once they exist, and that cleared vs in fulfillment is explained on the cards when they do.

## Persona red flags

People below are the vendor checking what they will be paid. The name is a label for that job, not a research participant. Sam and Riley are the rubric personas that hit the same job from assistive tech and from edge cases.

### House vendor — "what will I be paid?"

- The page never states one payable amount. Cleared net, in-fulfillment net, and the amber gross answer three different questions, and only the first is completed work.
- "Cleared" is completed reservations at the current fee. It is not "available", "held", "in a payout", or "paid". Those states exist on earning entries and are absent here.
- The amber total can be read as the surcharge they are waiting on. Source sums `total_price` and does not take the fee.
- Coral nets on cancelled, declined, and not-yet-accepted rows invite adding them into the same mental total as completed work.
- A failed ledger load, including a non-approved deny, looks like a house with no earnings and points them at inventory.
- A failed fee read still prints "Net after a 10% platform fee".
- "In motion" in the header and "In fulfillment" on the card are the same count with different names. The card's sentence says paid surcharges "still moving through delivery". The sum also includes `RETURNED`.
- The booking they are judging may be several costumes. The row shows `items[0]` only, with no quantity and no "+N". The renter name is on the payload and not shown. "Date" is `created_at`, not the rental window (`start_date` / `end_date`).
- Rows use `.earnings-row:hover` and are not links. Checking a payment means leaving for reservations, which the note under the ledger is the first place to say.
- An approved house with no payment method has `canAcceptReservations: false` (`PAYMENT_DETAILS_REQUIRED`). The layout then omits Earnings from the sidebar. The URL still renders. The page does not say why the nav dropped it. The header link **Payment details** is the matching settings screen, and that part is aligned.

### Sam — keyboard and screen reader, checking the same amounts

- The table has no `<caption>` and the column headers have no `scope`. Status is a span, not tied to the row as a named status.
- Loading is a skeleton with no text and no live region. A failure is not announced as a failure; it is the empty heading "No earnings yet".
- Chip and eyebrow type is `text-[9px]` and `text-[10px]` in uppercase with wide tracking. The payable amounts are larger (`text-3xl` / `text-4xl`), so the numbers can be heard or seen while the definition under them is the small line.
- Meaning is not color alone: labels exist. Confirmed and Completed share the same emerald classes and are distinguished by those labels.
- Header links are `h-10` (40px). The page adds no `focus-visible` ring; browser default outline is the only cue visible in source. There is no skip link inside the page. Sidebar links are real `<a>` elements.

### Riley — empty, error, long list, odd fee

- Resolved empty and failed fetch render the same block (F1). Refresh repeats the effect. There is no stale-data banner and no retry.
- A fee of `0.1` labels as 10%. Any rate whose percent is not an integer is labeled with `Math.round`, while the math uses the unrounded rate (F3). This critique did not observe a live rate.
- Integer pesos hide cents; non-integers show two decimals. A vendor comparing a row to a receipt can see both styles in one table.
- The ledger maps every returned reservation, newest `created_at` first, with no page size. A long history is one table and one stack of mobile cards.
- Mobile cards (`md:hidden`) drop Base and Surcharge. Gross and fee remain in a 10px line. The desktop table is `hidden` below `md`, so those columns are not on the phone at all.
- Hover on a row changes the background and does not navigate. That reads as a control that does nothing.

## All findings

| ID | Heuristic | Severity | Finding |
|----|-----------|----------|---------|
| F1 | Visibility; error recovery; user control | P0 | `catch` is empty. A thrown `listVendorReservations()`, including `ensureApprovedVendor` deny, leaves `reservations` at `[]` and renders "No earnings yet", three ₱0 cards, and **Open inventory**. No retry, no live region. |
| F2 | Match to the real world; error prevention | P0 | "Awaiting surcharge" shows the sum of `total_price` for `AWAITING_SURCHARGE_PAYMENT`. Fee is not applied. Paid adjustments are excluded there and excluded from the other cards, then included on the ledger row via `grossTotal`. The pending surcharge amount is not the headline. |
| F3 | Visibility; help | P1 | Cleared and in-fulfillment nets use the current `platform_fee_rate`, not `VendorEarningEntry.fee_rate` / `net_amount`. Payout statuses `AVAILABLE`, `HELD`, `INCLUDED_IN_PAYOUT`, and `PAID` are not shown. "Cleared" means `COMPLETED`. A failed fee fetch displays `DEFAULT_PLATFORM_FEE_RATE` `0.1` as "Net after a 10% platform fee". The label uses `Math.round(platformFeeRate * 100)`. |
| F4 | Error prevention; recognition | P1 | Every non-cart row shows a coral net. Statuses outside the three cards (including cancelled, declined, awaiting payment, vendor review) still get Fee and Net. `On ledger` can exceed Cleared + In motion + Paused with no remainder label. `payments` is unused. |
| F5 | Match to the real world; consistency; aesthetic | P2 | Resolved empty still shows fee copy on zero cards. Empty body says earnings appear once renters "clear review". The API list is every non-cart reservation, not a post-review subset. |
| F6 | Consistency; match to the real world | P2 | "In motion" and "In fulfillment" are one bucket. "Paused" and "Awaiting surcharge" are another. In-fulfillment copy says paid surcharges "still moving through delivery"; the sum includes all `ACTIVE_VENDOR_EARNING_STATUSES`, through `RETURNED`. Cleared shows gross only when gross is greater than 0. In-fulfillment never shows gross. |
| F7 | Flexibility; recognition | P2 | No filter, sort, search, pagination, or row href. Nine columns on desktop. Below `md`, base and surcharge are omitted. `.earnings-row` and `.earnings-mobile-card` change on hover and are not actions. |
| F8 | Recognition | P2 | Costume cell is `items[0]` only (`Costume.name`, else `Costume #{id}`), truncated at `max-w-[220px]`, with no extra-item count and no quantity. `User` is returned and not rendered. "Date" formats `created_at`, not `start_date` / `end_date`. |
| F9 | Aesthetic; consistency | P2 | Three equal hero cards. Coral emphasizes in-fulfillment. Header counts repeat the card counts. Eyebrow **Finance** / title **Earnings** does not use the house naming in `.impeccable.md`. Gold-soft chips used on overview are absent. Pattern is the flat admin metric grid the brief avoids. |
| F10 | Recognition; user control | P2 | Sidebar Earnings is included only when `canAcceptReservations` is true. Approved vendors with `PAYMENT_DETAILS_REQUIRED` keep the approved shell and lose the nav item. The route still renders and does not explain the missing link. **Payment details** does match settings. |
| F11 | Help | P3 | The note under the ledger is the first place that says to verify payment on reservations and to keep a method in settings. It does not define the three formulas or say the nets are recomputed from the current fee. |
| F12 | Recognition; visibility | P3 | Table has no caption or `scope` on `th`. Status chips are 9px uppercase. Header links are `h-10`. No `focus-visible` class on these links. The client page sets no title; the root default remains "SnapCos - Premium Costume Rentals". |
| F13 | Aesthetic | P3 | `formatPeso` without a digit argument hides `.00` on whole pesos and shows two decimals otherwise. Admin payouts force two decimals. This is a trust detail on a money ledger, not a second formula. |
| CL | Cognitive load | — | 6 checklist failures (focus, chunking, hierarchy, one-at-a-time, working memory, progressive disclosure). High extraneous load. Grouping and choice count pass. |

## Questions skipped: delegated summary run
