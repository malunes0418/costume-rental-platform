# Build SnapCos direction H: frontend and backend

## Context

The site feels unfinished and clunky, so you asked for a full redesign and chose direction **H** ([canvas](https://claude.ai/artifact/9GGJPN28c2Mg9xVSKs2YNx)). This plan turns it into the real site. The look alone isn't enough: H is built around "what day will you wear it?", four handoff photos, deposits and refunds, and the backend doesn't fully support those yet.

**Your decisions**
- Deposits are charged at checkout and refunded after the return.
- Cancelling or declining a paid PayMongo booking refunds it automatically.
- Each shop chooses how it gets paid: PayMongo **or** receipt.
- The 10% fee is taken on the rental and extra fees, not the courier.
- Light mode only for now.

**Problems found in today's code that this plan fixes**

| Problem | Where |
|---|---|
| Handoff photos can't be opened: the folder is dropped from the file path | `ReservationController.handoffProof` |
| Admins can't open handoff photos at all, so disputes can't be judged | `HandoffService.getHandoffProofFileForViewer` |
| Costume photos are sent as text inside a request capped at 1 MB, so most phone photos fail | `AddCostumeModal`, `app.ts` |
| Receipt bookings are paid to the shop directly, then listed as owed to the shop again | `PayoutService.syncEligibleEntries` |
| Declining a paid booking gives no refund | `VendorService.updateReservationStatus` |
| Lalamove tracking never shows: bookings don't store the courier provider | `ReservationFulfillment` |
| Anyone can see who booked a costume through the public availability call | `ReservationService.getAvailability` |
| Two people can check out the same dates at the same moment | `ReservationService.checkout` |
| Anyone can review a costume they never rented | `ReviewService.createOrUpdateReview` |

## How the money works

| | Shop chose PayMongo | Shop chose receipt |
|---|---|---|
| Renter pays | SnapCos, through PayMongo | The shop's own GCash, Maya or bank |
| Who holds the deposit | SnapCos | The shop |
| Cancel or decline | Refunded automatically | Shop gets a "send ₱X back" task and uploads proof; renter confirms |
| Return is fine | Deposit refunded automatically | Same task for the deposit |
| Payout | Added to the shop's balance | None; shown as "paid to you directly" |
| 10% fee | Taken before payout | Recorded as owed to SnapCos |

- The method is copied onto the booking at checkout, so a later settings change never affects it.
- If no PayMongo key is set, every shop falls back to receipt, as local and test setups do today.
- Free cancellation ends when the shop approves. After that, it goes through the shop or a dispute.
- Shop payout = 90% of (rental + extra fees), plus the courier fee if the shop arranged the courier, plus any deposit awarded in a dispute.
- `reservations.total_price` keeps its meaning (rental + courier). The deposit is a separate column, so existing totals stay correct.

## Phase 1: backend foundations

New migrations in `apps/backend/migrations/`, following `20260712100000-add-costume-category-label.js`. Everything is additive, so the current site keeps working.

1. **Handoff photos.** Use the existing `resolveUploadAbsolutePath` (`utils/fileStorage.ts`) and allow admins. Add a `delivery_provider` snapshot to `reservation_fulfillments`, set in `FulfillmentService.prepareReservationFulfillment`.
2. **Costume photos.** `POST /api/vendors/costume-images` (multipart, existing `upload` middleware, plus `sharp`, a new backend dependency) turns the photo upright, removes location data, caps it at 2000px and returns URL, width and height. `costume_images` gains `width`, `height` and `slot` (front, back, close-up, everything). Old photos keep working, and a small script fills in their sizes. Only photos at least 1000px wide get a double-size spot.
3. **Listing details for "Will it fit?".** Optional columns on `costumes`: height range, chest, waist, runs hot, box contents, condition note. Blank fields are hidden, never guessed.
4. **Browse by date.** `GET /api/costumes` and `/meta` accept `wearDate`, meaning arrives the day before and goes back the day after. The filter goes in `costumeListWhere.ts` and compares overlapping bookings with `stock`. "Today" is always Manila time. Include the shop name in list results.
5. **Snap and calendar.** `GET /api/costumes/snap` returns one random free costume. `GET /api/costumes/:id/booked-days` returns dates only, and the existing availability call stops returning renter data.
6. **Add to cart with dates.** `addCostumeToCart` accepts optional dates and delivery choices, reusing `applyCartConfiguration`.
7. **Safe checkout.** Lock the costume, check dates and change status in one transaction.
8. **Reviews.** Require a completed rental. Add `GET /api/reviews/my`.

## Phase 2: payments, deposits and refunds

1. **Shop's choice.** `vendor_profiles.checkout_method` (`PAYMONGO` or `RECEIPT`), set in shop settings and shown at checkout. It defaults to PayMongo. Checkout rejects the method the shop didn't choose.
2. **Booking snapshot.** `reservations` gains `checkout_method`, `deposit_amount` and `deposit_status` (none, held, returning, returned, partly kept, kept). Existing bookings are filled in from `payments.provider`, with no deposit.
3. **Charging.** `PayMongoCheckoutService` and `PaymentService.uploadProof` charge `total_price + deposit_amount`, with the deposit as its own line. A `deposits_enabled` platform setting starts **off**, so you can go live and test before turning it on.
4. **Refunds.** New `refunds` table and `RefundService`, with `createRefund` and `retrieveRefund` added to `PayMongoClient`.
   - One refund per payment, booking and type, and never more than was paid. The refund is saved before PayMongo is called.
   - An unclear result, such as a timeout, is checked with PayMongo first and never blindly retried.
   - Listen for PayMongo's refund events. PayMongo doesn't re-send missed ones, so a 15-minute check started from `server.ts` also updates open refunds.
   - Anything PayMongo refuses goes to a **Refunds** queue for your team.
5. **When refunds happen.** Renter cancels before approval, shop declines, admin cancels a paid booking, return marked "All good" (deposit only), or a dispute decision. Paid surcharges are refunded with the booking.
6. **Payouts.** `PayoutService` uses the new formula and stores each part. Receipt bookings get a `DIRECT` status and are never paid out. The migration moves unpaid receipt entries to `DIRECT`; past payouts are left alone and listed for you to review.
7. **Earnings.** `GET /api/vendors/earnings` reuses `PayoutService.getVendorDetail`, replacing totals worked out in the browser.

**PayMongo limits to confirm with PayMongo before launch.** Its guides disagree on whether QR Ph can be refunded and whether GrabPay allows partial refunds. Maya partial refunds can only start the next day. The admin queue covers these cases. Sources: [refunds guide](https://docs.paymongo.com/docs/payment-acceptance-refunds), [QR Ph refunds](https://docs.paymongo.com/docs/qrph-refunds), [refund events](https://docs.paymongo.com/reference/webhook-resource).

## Phase 3: disputes both sides can open

1. `POST /api/reservations/:id/disputes` for the renter or shop on that booking, from dispatch until the return is accepted. One open dispute per booking. Extend `DisputeService`, and limit reading and replying to the two sides and admins.
2. A shop's "Report damage" adds the return photo, marks the costume returned and opens the dispute. "All good" confirms the return and completes the booking in one step.
3. An open dispute blocks completion, the deposit refund and the payout.
4. Dispute details include all four photos with times. The admin decision records how much of the deposit each side gets, any rental refund and a note, then starts the refund and tells both sides.

## Phase 4: H design kit (frontend)

Read the relevant guides in `apps/web/node_modules/next/dist/docs/` first, as `apps/web/AGENTS.md` requires.

- **Theme:** replace the tokens in `globals.css` with H's coral, near-black, gold and greys. Load Tilt Warp and Red Hat Text through `next/font`. Remove the theme switch, dark styles and grain overlay.
- **Shared pieces** in `components/snap/`: `SnapHeader` (coral for renters, black for shops and admin), `CurvedHem`, `SnapHand`, `Sparkle`, `CostumePhoto` (shows the whole costume on a softened copy of itself, so weak photos still look intentional), `CostumeTile`, `DateTrio`, `PayPanel`, `StatusPill`, `FourSnaps`, `PhoneTabBar`.
- Restyle `components/ui/*` in place (`button`, `input`, `dialog`, `calendar`) so undrawn pages pick up H.
- Respect reduced motion, keep visible focus and use 44px touch targets.

## Phase 5: renter pages

| Page | Canvas screens | Main change |
|---|---|---|
| `/` | HHome, HPhone, HPhone2 | Date-first search, uneven grid, "Snap again" |
| `/costumes/[id]` | HCostume, HSmall | Fit check, calendar, one-tap add to cart. Phone booking bar stays under the header, where you moved it |
| `/login`, `/register` | HLogin, HPhone4 | One shared page with Log in and Join |
| `/cart` (new) | HCart, HPhone5 | Replaces `CartDrawer` and `ReservationWizard`. Pay each shop on its own, by that shop's method, with the deposit shown |
| `/reservations` | HRentals, HPhone3, HPhone6 | Four snaps, tracking, cancel, refund and deposit status, rating |
| `/messages` | HMessages, HPhone7 | Restyle; keep `MessengerContext` and live chat |

The PayMongo return page, wishlist, notifications, account, shop and profile pages weren't drawn. They get the same kit and keep their current features. `reservations/page.tsx` (919 lines) is split into smaller components as it's rebuilt.

## Phase 6: shop pages

- `/vendor/apply` (HApply), `/vendor` (HShop, HPhone8: today's jobs and the two-week rack), `/vendor/earnings` (HEarn), and photos and listing details (HPhotos, replacing the add and edit pop-ups).
- `/vendor/settings`: **"How do you want to get paid?"** PayMongo or receipt, each explaining who holds the deposit and who sends refunds.
- `/vendor/reservations`: "Send ₱X back" tasks for receipt shops, plus "Report damage". Split this 1,467-line page as it's rebuilt.
- Inventory and subscription get the kit without new features.

## Phase 7: admin pages

- `/admin` (HAdmin): new shops, flagged costumes, disputes, payouts and the new Refunds queue, including shop refunds unsent after 3 days.
- `/admin/disputes/[id]` (HDispute): photo comparison and the money decision.
- The other admin lists get the kit; `AdminDataTable` and `AdminDetailDrawer` are restyled once for all of them.

## Phase 8: finish

- Delete replaced components and unused CSS.
- Update `DESIGN.md`, `DESIGN.json`, `PRODUCT.md`, `TODO.md`, seed data and `openapi.json`.

## Order and rollout

- Work happens on `claude/wizardly-turing-apx8tq`, with a commit per step. The first commit saves this plan to `docs/superpowers/plans/`.
- Phases 1–3 can go live before the redesign. Phases 4–8 should go live together, so visitors never see half of each design.
- Turn on `deposits_enabled` last, after one real PayMongo payment and refund.
- No pull request is opened unless you ask.

## How it will be checked

- **Backend (Vitest, tests first):** date overlap and stock, deposit totals, every refund trigger, duplicate and timed-out refunds, the payout formula for both methods, dispute permissions, photo access.
- **Migrations:** run up, down and up again on a copy of the seeded database.
- **Browser (Playwright):** update the existing specs, keeping their test ids. Add receipt booking with a shop refund, PayMongo booking with cancel and refund, the full four-snap rental with the deposit returned, and damage to dispute to decision. PayMongo is replaced by a small local stand-in through `PAYMONGO_BASE_URL`.
- **By eye:** every page at 390px and 1280px beside its canvas screen, using the seeded costume photos plus small, dark and sideways ones. Run an accessibility check too.
- **Each phase:** `npm run build` and both test suites pass, with no new lint errors (lint already fails today).
- **Needs you:** PayMongo test keys for a real test-mode payment, then one small live payment and refund. PayMongo's guide says only live payments can be refunded.

## Not included

- Collecting the 10% that receipt shops owe. It is recorded and shown, but not charged.
- Dark mode, and automatically releasing dates held by abandoned checkouts.
