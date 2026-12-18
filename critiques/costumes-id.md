⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/costumes/[id]`
- **Page:** `apps/web/src/app/costumes/[id]/page.tsx`
- **Layout:** `apps/web/src/app/layout.tsx` (Fraunces + Plus Jakarta Sans, `ConditionalNavbar`, top-right toaster) and the storefront `Navbar` (pill search, cart, account). The category rail renders only on `/`.
- **Read one import deep:** `CostumeStageGallery`, `CostumePurchasePanel` (includes `CostumeCallSheet`), `CostumeActSection`, `CostumeReviewsSection`, `CostumeMobileActionBar`, `CostumeDetailLoadingStage`, `CostumeCard` (related grid), `ReservationWizard`, `Alert`.
- **Method:** Source only. No detect CLI, no dev server, no browser. Nothing below is a claimed live render.

## Design Health Score

4 is excellent. Bands (of 40): 36–40 Excellent, 28–35 Good, 20–27 Acceptable, 12–19 Poor, 0–11 Critical. This is a booking surface, so heuristics 7 and 10 are scored.

| # | Heuristic | Score | What earns the next point |
|---|-----------|-------|---------------------------|
| 1 | Visibility of system status | 2 | F2, F6. Loading and cart toasts exist; a reviews failure blanks the look, and availability never becomes status on the dates. |
| 2 | Match between system and real world | 2 | F1. The per-day sentence says delivery and return are included. The fee model and the wizard total say otherwise. |
| 3 | User control and freedom | 3 | F4. Marketplace and category crumbs, wizard Back, and cart exist. Chosen dates die on refresh and on the login redirect. |
| 4 | Consistency and standards | 2 | F5, F14. Reserve and Add to cart are different products. Root fonts are Fraunces and Plus Jakarta Sans; `.impeccable.md` locks Host Grotesk and Source Sans 3. |
| 5 | Error prevention | 2 | F1, F6. Past days are blocked on the page calendars. Overlap is optional, and the displayed quote omits fulfillment fees. |
| 6 | Recognition rather than recall | 3 | F15. Price, dates, and actions sit together on desktop. The missing-date warning is a top-right toast, away from the fields and the bottom bar. |
| 7 | Flexibility and efficiency | 2 | F6. Gallery arrows and navbar search are real accelerators. The fast path (Add to cart) drops the quote, and availability is buried in the wizard. |
| 8 | Aesthetic and minimalist design | 3 | F7. The stage and the purchase column are quiet. Category, size, and theme are printed twice, and empty facts become "Not specified". |
| 9 | Error recovery | 2 | F2. The destructive alert and the empty copy for photos, description, and reviews exist. The failure title is "Error", with no retry. |
| 10 | Help and documentation | 2 | F1, F17. The pricing note is the only booking help, and it misstates the total. Reserve vs cart vs a later surcharge is unexplained on the page. |
| **Total** | | **23/40** | **Acceptable** (57%, band 20–27). Significant improvements before a renter can trust the quote. |

Cognitive load checklist: 3 of 8 fail (one thing at a time, minimal choices, working memory). Chunking, grouping, hierarchy, single focus, and progressive disclosure hold. **Moderate** load.

## Design specificity against .impeccable.md

The locked storefront is utility-forward, theatrical, and trustworthy: coral primary actions, curtain black and gold, real listing data, no fabricated ratings or discount prices.

**Holds**

- Primary action is a coral filled button (`bg-primary`): "Reserve this look" on desktop, "Reserve" in the bottom bar. Add to cart and Message vendor stay outline.
- The gallery is a stage: curtain-black field, gold hairline, coral selected frame, "Inspect fabric", wishlist control with a text label ("Save to wishlist" / "Remove from wishlist").
- Copy on the page is in house voice: "What's in the look", "Verified house", "Ships to you, then you send it back", "Rent it and be the first to say how it wore."
- **Listing cards and the peso figure use real fields.** `CostumeCard` (related, `compact`) and the purchase price call `getCostumePricingSummary`. Per day uses `base_price_per_day` and the label "per day". Package uses `package_price` and "package / N days". No star row, sold count, or compare-at price on the card. Reviews use `avgRating`, `ratingCount`, and the fetched `Review` rows. The package sentence "₱X off per unused day" is the stored `package_unused_day_discount`, not a made-up sale. A missing or zero adjustment still prints "₱0 off" (F18).

**Breaks**

- **Trust.** Per-day `pricingNote` is "Delivery and return included." `calculateCostumePrice` is the costume subtotal only. `CostumeDetailResponse.effective_fulfillment` is never read. `ReservationWizard` adds `fulfillmentFees` and can warn about an outside-area surcharge. The renter sees a complete-looking price that is not the wizard total (F1).
- **Trust signal is unwired.** "Verified house" renders only when `owner.vendor_status === "APPROVED"`. `CostumeService.getById` selects owner `id` and `name`, plus `VendorProfile.business_name`. The pill cannot appear (F3).
- **Type.** `layout.tsx` loads Fraunces (`--font-display`) and Plus Jakarta Sans (`--font-sans`). The brand lock is Host Grotesk and Source Sans 3. Both loaded families are on the Impeccable reflex-reject list (F14).
- **Generic filler.** The related heading is "You may also like" (F10). The brand direction says to avoid generic SaaS filler. "More in {category}" is already the in-section link.

**Pattern check (source)**

- **Side-stripe borders:** the purchase column and its loading silhouette use `xl:border-l xl:border-border/70`. Tailwind `border-l` is 1px, a column rule. The ban is a side stripe wider than 1px. This route has no `border-l-2` or wider accent stripe on cards, alerts, or reviews.
- **Gradient text:** no `background-clip: text` / `bg-clip-text`. Button `bg-clip-padding` clips the padding box. Stage curtains and the gold stage line are overlays on the photo frame, not text fills.
- **Loading / empty / error:** all three exist in source. `CostumeDetailLoadingStage` is a `role="status"` skeleton (gallery, dates, details, reviews, mobile bar). Empty gallery: "No photos yet". Empty description: "No description has been added for this costume yet." Empty reviews: "No reviews yet…". Related costumes render nothing when the list is empty (correct; no fake row). Error: destructive `Alert` with title "Error" and `error ?? "Not found"`. Recovery is thin (F2). Admin renders `null` and then `router.replace("/admin")` (F19).

## Overall impression

The page already knows it is a costume house: the photo sits on a lit stage, the price is a real peso amount in coral, and the booking column is a hairline rail rather than a stack of cards. A renter can see the look, the vendor name, a date range, and a reserve button without hunting. The decision still isn't safe. The number under the title ignores delivery fees the wizard later adds, Add to cart never uses the dates the page just asked for, and overlap is a button the renter can skip. Loading, empty, and error states are implemented; the error state doesn't help anyone recover, and a reviews failure takes the costume down with it.

## What's working

1. **The stage is specific.** `CostumeStageGallery` uses the curtain-black / gold / coral tokens, a real image or an explicit "No photos yet" state, a filmstrip, and "Inspect fabric". It does not fall back to a generic thumbnail card.
2. **Cards and the headline price are real data.** Related `CostumeCard`s and the purchase figure format API prices only. There is no invented rating, sold count, or strikethrough discount on the card.
3. **The loading skeleton matches the booking layout** and announces "Loading costume details". Empty description and empty reviews have house-voice copy instead of a blank box.

## Priority issues

### F1 — P1

- **What:** For per-day listings the note under the price says "Delivery and return included. Choose dates to see your quote." The quote is `calculateCostumePrice` (costume subtotal). `effective_fulfillment` is on the detail payload and unused. In the wizard, the review step adds a "Fulfillment fees" line and a total of subtotal plus fees.
- **Why:** A renter deciding to book treats the coral number as the price. Support-level surprise shows up when the wizard total is higher. The brand rule is real prices only; this sentence overclaims a fee the model charges separately.
- **Fix:** Build the page quote from the costume subtotal plus `fulfillmentFeesForBookingMethods(effective_fulfillment, …)`. If the fee sum is 0, say so. Otherwise label "Costume" and "Delivery and return" as two amounts before Reserve. Delete "included" when the fee is non-zero.

### F5 — P1

- **What:** Reserve requires start and end, then opens `ReservationWizard`. Add to cart calls `addCostumeToCart(id)`, whose body is `{ costumeId, quantity }` only, then opens the cart. The mobile bar offers both, plus Message vendor, as equal-height buttons.
- **Why:** Two actions that look like one decision produce different commitments. The renter can skip the quote, the fees, and the dates by using the fast path.
- **Fix:** One path. Both actions require dates, show the same rental-plus-fees quote, and submit that selection. Keep Message vendor as text, not a third full-width button.

### F6 — P1

- **What:** Page date fields only disable days before today (and end-before-start). They never call `getAvailability`. The wizard's "Check availability" button is optional. `goNext` on the dates step advances without it. The wizard calendars don't disable past days. Confirm doesn't call the check either.
- **Why:** The renter can choose a range, see a quote, and continue with no signal that the look is already held. The page gives no booked-day status at all.
- **Fix:** Disable past days on both calendars. Mark overlapping days from the availability API on the page. Run the overlap check before Next and before confirm, and show the result on the date fields.

### F2 — P1

- **What:** `Promise.all([getCostume(id), listCostumeReviews(id)])` — a reviews failure rejects the costume too. The error view is an alert titled "Error", body `error ?? "Not found"`, and a crumb that says "Home". No retry.
- **Why:** A renter who could still judge the look, the price, and the photos gets a dead page because reviews failed. "Error" doesn't say what failed or what to do.
- **Fix:** Load reviews after the costume. On costume failure, title it "This look didn't load", keep the plain-language message, and offer Retry plus Marketplace. On reviews failure, keep the look and replace the reviews block with the same retry.

### F4 — P2

- **What:** Start and end live in component state. The URL is read once (`startDate` / `endDate` search params) and never written back. Login for Reserve, Add to cart, and the toast action uses `next=/costumes/${id}` with no dates. Message vendor does preserve `?message=1`.
- **Why:** The renter who is sent to log in, or who refreshes, has to remember the range. That is the working-memory failure on the booking decision.
- **Fix:** Write the chosen dates into the query string, and append them to every login `next`.

## Persona red flags for a renter deciding to book

Personas are the e-commerce set (Jordan, Casey, Riley). `.impeccable.md` Users are vendors; no extra renter persona was invented.

### Jordan — first time renting a costume

- The coral price reads as the full cost. "Delivery and return included" will be taken literally. Fees appear only inside the wizard review step.
- "Audience", "package / N days", and "Fit and listing facts, once" need translation. Gender is a free string (seed values include Women, Men, Unisex) shown under Audience.
- Nothing on the page says what Reserve commits, versus Add to cart, versus a later outside-area surcharge (that warning exists only in the wizard).
- The vendor is a name. "Verified house" cannot render with the current owner payload, so there is no trust cue and no explanation of its absence.
- If the page fails, the heading is "Error".

### Casey — phone, one hand, interrupted

- The stage is up to `52vh` before the title, the price, and the date fields. Reserve sits in the bottom bar, which is the right zone, but the dates are not.
- Missing dates fire `toast.message` into the layout toaster at **top-right**. The fields are mid-page. The thumb is on the bottom bar.
- The bar order is price, Message vendor, Add to cart, Reserve. Three `h-11` `shrink-0` buttons plus the price use `flex-wrap`, so the primary action is the last control and can wrap onto a second row.
- Leaving to log in drops the dates (F4). Coming back means picking them again.

### Riley — probes the edges

- Reviews endpoint failure blanks a costume that `getCostume` may have returned (F2).
- Add to cart and Reserve disagree (F5). Skipping "Check availability" still allows Next (F6).
- A package with a null or 0 unused-day field still renders "₱0 off per unused day and ₱0 per extra day".
- `quoteAmount &&` treats a ₱0 subtotal as missing and shows the list price instead (F18).
- `lookCaption` labels index 0 "FRONT" even when a different image is `isPrimary`, and labels the last frame "DETAIL" from position alone (F9).
- An unknown id ends at "Error" / "Not found" with no retry. Admin hits `return null` before the redirect (F19).

## All findings

Uncapped. Priority issues above are the five that most change the booking decision.

| ID | P | H | Where | What | Fix |
|----|---|---|-------|------|-----|
| F1 | P1 | H2, H5, H10 | `page.tsx` pricing note; `CostumePurchasePanel` quote; wizard review total | Per-day copy says delivery and return are included. The page quote is the costume subtotal. The wizard total adds fulfillment fees from `effective_fulfillment`, which this page never reads. | Show costume and fulfillment as separate amounts from the detail payload. Say "included" only when the fee sum is 0. |
| F2 | P1 | H1, H9 | `page.tsx` load effect and error return | Reviews failure rejects the costume request. Alert title is "Error". Crumb says Home. No retry. | Split the requests. Retry on the costume error. Keep the look up when only reviews fail. |
| F3 | P2 | H2 | `ownerIsApprovedVendor`; `CostumeService.getById` | "Verified house" needs `vendor_status === "APPROVED"`. The public owner attributes are `id` and `name` plus business name. | Return `vendor_status` on the public owner, or remove the pill until that field is on the payload. |
| F4 | P2 | H3, H6 | Date state and login `next` | Chosen dates are not written to the URL. Login `next` drops them. Refresh drops them. | Persist `startDate` and `endDate` on the query string and on the login redirect. |
| F5 | P1 | H4, H5, H7 | `openWizard` vs `handleAddToCart`; `CostumeMobileActionBar` | Reserve opens the wizard and demands dates. Add to cart posts the costume id only. | Require dates for both, and submit the same quote. |
| F6 | P1 | H1, H5, H7 | Page `DateField`; `ReservationWizard` dates step | Availability is a skippable wizard button. Page calendars don't show held days. Wizard calendars don't disable past days. Next and confirm don't check. | Block past and overlapping days on both calendars. Check before Next and confirm. |
| F7 | P2 | H4, H8 | Purchase meta line and `CostumeCallSheet` | Category, size, and theme render under the title and again under Details. Empty values become "Not specified". The subtitle says the facts appear once. | Keep the call sheet. Drop the meta line. Omit empty rows. |
| F8 | P3 | H2 | Call sheet "Audience" | `gender` is a free string, labeled Audience, fallback "Flexible fit". | Label it Fit and show the stored value. |
| F9 | P2 | H2 | `lookCaption` | FRONT, DETAIL, and ANGLE are assigned from index. Index 0 is FRONT even when another image is primary. | Caption with position and `isPrimary` only. |
| F10 | P3 | H8 | Related `CostumeActSection` | Heading "You may also like" is generic marketplace filler. | Use the category line already in that section ("More in {category}"). |
| F11 | P2 | H3 | Own-listing alert | "You cannot add your own costume to your cart." No path onward. | Link the owner to the vendor editor for this costume. |
| F12 | P3 | H4 | Error breadcrumb | Success crumb says Marketplace. Error crumb says Home. | Use Marketplace in both. |
| F13 | P3 | H4 | `CostumeDetailLoadingStage` | The skeleton draws a top breadcrumb. The loaded crumb sits inside the purchase column. | Place the skeleton crumb where the loaded crumb is. |
| F14 | P2 | H4 | `layout.tsx` fonts | Display is Fraunces and UI is Plus Jakarta Sans. The brand lock is Host Grotesk and Source Sans 3. | Load the locked pair for the storefront. |
| F15 | P2 | H6, H9 | `hasRentalDates` toast; layout toaster | The missing-date message is a top-right toast. The fields sit under the stage. The CTA is the bottom bar. | Put the message on the date fields and move focus there. |
| F16 | P3 | H8 | Meta line in `CostumePurchasePanel` | The line is `text-[10px]` uppercase with wide tracking. | If the line stays, use at least `text-xs`. |
| F17 | P2 | H10 | Action group | The page doesn't say what Reserve holds, what Add to cart saves, or that an outside-area surcharge can appear later (wizard only). | One sentence under the quote: what each action commits, with fees already visible. |
| F18 | P3 | H5 | `displayedAmount` | `quoteAmount &&` treats ₱0 as absent and falls back to the list price. Package copy always prints the "off per unused day" sentence, including ₱0. | Null-check the quote. Hide the unused-day sentence when both adjustments are 0. |
| F19 | P2 | H1 | Admin branch in `page.tsx` | `user.role === "ADMIN"` returns `null`, then `router.replace("/admin")`. | Redirect without an empty main column. |
| F20 | P3 | H6 | Gallery filmstrip | `role="tablist"` / `role="tab"` with no tabpanel. | Point the tabs at the stage, or drop the tab roles and keep the buttons. |

## Questions skipped

Delegated summary run. Detect CLI and live browser were skipped on purpose. No visual contrast measurement, no responsive screenshot, no network trace. Scores are from the files named above.
