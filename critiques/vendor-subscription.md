⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/vendor/subscription`
- Page: `apps/web/src/app/vendor/subscription/page.tsx`
- Layout: `apps/web/src/app/vendor/layout.tsx`. Marketplace navbar is not rendered: `ConditionalNavbar` returns null for `/vendor` and `/vendor/*`.
- Approved houses get the cream sidebar. Its gold-soft pill reads **House plan · Active** when `vendorStatus === "APPROVED"`. Unapproved houses get a slim house header whose pill prints the raw status enum.
- Adjacent failure surface, cited only where the subscribe button hands off: `apps/web/src/app/vendor/subscription/return/page.tsx`.
- Judgment is source-only. No dev server, no browser, no `impeccable detect`, no checkout session opened. Nothing below is a live observation.

Primary job: a boutique owner deciding whether to pay for the house plan. Three questions: what the price is, what the payment changes, and what they see if checkout fails.

## Design Health Score

Cognitive load: **high** (6 of 8 checklist items failed).

| Checklist | Result | Evidence on the pay decision |
|---|---|---|
| Single focus | Fail | Hero, three status chips, call sheet, six cue cards, and the price stage all compete. The fee is restated in the hero, the fee chip, the call sheet, cue 01, the price blurb, and the checklist. |
| Chunking | Fail | Six cues sit in one list. The fee, a limitation, and the benefits share equal cards. |
| Grouping | Pass | Left column is the call sheet. Right column is the price stage. Chips sit together. |
| Visual hierarchy | Fail | The H1 is `text-4xl` / `md:text-6xl`. The price is `text-7xl` / `md:text-8xl`. The pay control is `text-xs` uppercase. |
| One thing at a time | Fail | Approval, membership, and the platform fee are decided in the same header. The sidebar can already say the plan is active. |
| Minimal choices | Pass | One plan. Two actions: coral subscribe, and one secondary link. |
| Working memory | Fail | "Per month", "/ month", "30 days", "Renewal date", and "billing period" describe one prepaid window. Applicants never see the 30-day sentence. |
| Progressive disclosure | Fail | Every cue body is expanded, then the same six titles repeat beside the button. |

Decision point over four items: the price stage holds six checklist lines, the ₱29 price, a fee sentence, and two buttons. The hero adds three more chips (price or "Live", vendor status, fee).

| # | Heuristic | Score | Key issue |
|---|-----------|-------|-----------|
| 1 | Visibility of system status | 2 | F1, F2, F5. Loading, "Opening PayMongo…", and the active/upsell split exist when reads succeed. A failed read still looks like "not subscribed." Next point: F1, F5. |
| 2 | Match between system and real world | 2 | F3, F4, F13. House language is fluent. The bill is described as a month, a renewal, and a 30-day prepay at once. Next point: F3. |
| 3 | User control and freedom | 2 | F5, F6. Secondary links leave the page. The pay commit has no on-page review, and a failed checkout does not stay on the price stage. Next point: F6. |
| 4 | Consistency and standards | 2 | F2, F7, F13. Coral is the primary CTA. **House plan · Active** is gold-soft in the sidebar for approval. The paid page pill is emerald "Plan active." Next point: F2, F7. |
| 5 | Error prevention | 2 | F1. The subscribe button renders whenever the client has no active object, including when `getMySubscription()` rejected. `createCheckout` does not look up an existing membership before opening PayMongo. Next point: F1. |
| 6 | Recognition rather than recall | 3 | F8, F3. Upsell shows ₱29 and the cues. The checklist drops caveat bodies. The active view drops ₱29. Next point: F8, F3. |
| 7 | Flexibility and efficiency | 2 | One plan and a native pay button. A shortcut would not clarify the charge. Leave at 2. |
| 8 | Aesthetic and minimalist design | 2 | F9. The price is clear. The fee and the six cues are drawn twice. Next point: F9. |
| 9 | Error recovery | 2 | F5. Start failures are a toast. Later failures live on the return route, then "View membership" reloads the upsell with no record of them. Next point: F5. |
| 10 | Help and documentation | 2 | F3, F6. The 30-day sentence is under the button and only for approved vendors. The decision page has no "if checkout fails" line. Next point: F3, F6. |
| **Total** | | **21/40** | **Acceptable** (52.5%). Band 20–27: significant improvements before a vendor can pay with confidence. |

No heuristic is n/a. A 4 is unused. P0 count is 0: the button can still be pressed. The damage is a confident wrong decision, which is P1.

## Design specificity

**Product-specific voice, category-standard pricing layout.**

The frame is SnapCos. Eyebrows say "Vendor House · Plans" or "Vendor House · Membership." Headlines say "Snap into the house," "Run the house," or "You're in the cast," with the last word in italic coral. The left rail is a "Call sheet" of numbered cues. Sparkles, `subscription-hero-glow`, and the coral-to-gold `subscription-price-stage` use the logo palette. Host Grotesk display type and the coral pill button match the vendor surface. A rebrand would have to rewrite the words.

The decision architecture is a pricing page any membership could use: hero metrics, a six-up feature grid, a sticky price card, checkmarks, one primary button. `.impeccable.md` asks vendor tools to avoid flat admin-card grids and generic SaaS filler. Six equal `subscription-cue` cards are that grid. Emerald "Plan active" / amber "Trialing" is status-by-color from a dashboard kit. The brand's paid signal is the gold-soft **House plan · Active** pill, and this page does not use it for a paid membership.

Deterministic scan: skipped. Detect CLI was not run. This is not a clean scan.

Visual overlays: none. Live browser was not started. No overlay was injected.

## Overall impression

The amount is the loudest object on the unpaid page, and there is only one plan, so a vendor can see ₱29. They cannot see one answer for how long that ₱29 lasts, whether it renews, which of the six cues the payment actually changes, or where a failed checkout leaves them. The emotional peak should be the coral button. The valley is cue 01: a platform fee wearing a checkmark. The end of a failed payment is a toast, or a return screen whose only way forward wipes the explanation. That is a weak ending for a charge.

## What's working

1. **One price, one coral action.** Unpaid, ₱29 appears in the hero chip and as display type on `subscription-price-stage`, with a single `bg-primary` button, "Subscribe with PayMongo," and `shadow-coral`. The secondary control is an outline link. That matches the brand rule that coral is the primary CTA, and it avoids a three-tier plan grid.
2. **Application and membership are named as two tracks when the reads succeed.** The hero chip says Apply, Review, Resubmit, or Approved. Applicant fine print says membership and application are separate. Secondary labels change with `vendorStatus` (Start application, Resubmit application, Back to overview, Manage inventory).
3. **The return route has distinct outcome sentences.** After PayMongo, `viewCopy` in the return page says "Membership confirmed," "Payment didn't go through," "Checkout cancelled" ("No charge was made. Membership starts after the ₱29 payment."), or "Not confirmed yet." Those sentences exist in source. The membership page does not repeat them.

## Priority issues

### F1 · P1 — A failed read still looks like a vendor who has not paid

**What:** `load` uses `Promise.allSettled`. A rejected `getMySubscription()` leaves `subscription` null. A rejected `getVendorProfile()` leaves `vendorStatus` at `"NONE"`. A rejected or non-numeric `getPlatformFeeRate()` leaves `feeRate` at `0.1`. `loading` then becomes false and the upsell renders. Cue 01 says the percent "matches admin settings and the earnings ledger."

**Why it matters:** The pay decision is built on those three reads. A failed subscription read offers "Subscribe with PayMongo" to someone who may already be active. `PayMongoSubscriptionService.createCheckout` does not look up an existing membership; a later paid sync calls `extendMembership`, which adds 30 days. A failed fee read shows 10% as if it were the admin rate. A failed profile read labels an approved house "Apply."

**Fix:** Keep the coral button disabled until the subscription read fulfills. If it rejects, show an inline retry on the price stage and do not render ₱29 as a call to pay. If the fee read rejects, say the rate is unavailable instead of printing 10%. If the profile read rejects, say house status is unavailable instead of "Apply."

### F2 · P1 — "House plan · Active" is on screen while the page still asks for ₱29

**What:** For an approved vendor the sidebar pill is gold-soft and reads **House plan · Active**. The mobile header uses the same words. The pill is tied to `vendorStatus === "APPROVED"`, not to `subscription.status`. The unpaid page then says "Run the house," shows an "Approved" gold-soft chip, and the coral subscribe button.

**Why it matters:** A vendor deciding whether to pay can take the pill as proof the house plan is already paid. The brand note assigns that gold-soft pill to the plan. Here it marks approval.

**Fix:** Let the gold-soft pill say the house is approved. Reserve **House plan · Active** for `subscription.status === "ACTIVE"`, and use that same pill on this page when the membership is live. Until then the page should be the only place that talks about the plan.

### F3 · P1 — ₱29 is a month, a renewal, and a 30-day prepay at the same time

**What:** The unpaid hero chip says "₱29" / "Per month." The price stage says "₱29" / "/ month." Approved fine print says "₱29 on PayMongo covers 30 days. Pay again before it ends to add another month." Applicant fine print does not say 30 days. After payment, `end_date` is labeled "Renewal date," and the cancel note says changes "take effect at the end of your billing period." `PRO_VENDOR_PLAN` is `amountPesos: 29` and `periodDays: 30`. `extendMembership` adds `MEMBERSHIP_PERIOD_MS` from the current end, or from now if the row is lapsed. The checkout line item description, "30 days of Pro Vendor membership," is sent to PayMongo and is not shown on this page. The active view never repeats ₱29.

**Why it matters:** The vendor cannot tell whether the card will be charged again. "Renewal date" and "billing period" describe a recurring bill. The service that records payment adds a prepaid window.

**Fix:** Put one line directly under ₱29 for every unpaid vendor, applicant or approved: "₱29 prepaid for 30 days. It does not renew. Pay again to add 30 days." On the active view, label `end_date` "Access ends" and restate the amount to add 30 days. Rewrite the support note so it describes that prepaid window.

### F4 · P1 — The six cues do not say what the ₱29 payment changes

**What:** `planCues` lists a platform fee, unlimited listings, storefront placement ("Membership does not jump the line"), direct messaging, an earnings ledger, and email support. The price stage repeats the six titles with check icons, so the fee and "Storefront placement" read as included perks. Approved unpaid hero copy says "Pro Vendor unlocks unlimited listings." Active copy says "List freely and accept reservations." `VendorService.buildCapabilities` sets `canPublish` and `canAcceptReservations` from `APPROVED` plus a payout method. `subscriptionMiddleware` would 403 with "Active subscription required," and nothing imports it.

**Why it matters:** The page asks the vendor to pay for a cast of features. Source for publish and reservations does not read the subscription. The honest limitation (no line jump) is in the left card body, not in the checklist next to the button.

**Fix:** Split the price stage into "You pay" (₱29 for 30 days, and the fee as a cost) and "What membership changes." Keep a cue in the paid list only when a mounted gate actually checks the subscription. Move "does not jump the line" into the checklist line itself. Until that gate exists, stop telling the vendor that ₱29 unlocks listings or reservations.

### F5 · P1 — A failed checkout does not stay with the decision

**What:** `handleSubscribe` sets the button to "Opening PayMongo…" and, on success, `window.location.assign(session.checkoutUrl)`. On throw, it calls `toast.error` with `error.message` or "Failed to subscribe. Please try again." `ApiError` carries the JSON `message`, so a 503 is "PayMongo checkout is not configured" and a 502 is "PayMongo checkout could not be started. Try again in a moment." There is no inline alert on the price stage. Success and cancel URLs are `/vendor/subscription/return`. That page copies: failed → "Payment didn't go through" / "Try again from the membership page."; cancel → "Checkout cancelled" / "No charge was made."; pending → "Not confirmed yet" / "You can leave. Membership starts when PayMongo confirms the ₱29 payment." The action is "View membership," back to this route, which has no result banner. `syncCheckout` maps `AMOUNT_MISMATCH` to `PENDING`, not `FAILED`. A missing `ref` on a non-cancel return, and a sync throw after the retries (`attempts + 1 < 5`), settle to the pending view unless `result === "failure"`. The backend return URL sets `result` to `success` or `cancel` only.

**Why it matters:** Start failure is a toast the vendor can miss. After PayMongo, "Not confirmed yet" also covers a sync error and an amount mismatch, and it tells them they can leave. Coming back to the membership page drops the reference and the outcome. They cannot tell whether ₱29 was charged.

**Fix:** Render start failures inline on the price stage, with the server message and the same coral button as retry. On the return page, send amount mismatch and exhausted sync errors to the failed view, with "No membership was added" and the reference. Keep that outcome visible on `/vendor/subscription` until the vendor dismisses it. Leave the pending copy for an actual `PENDING` settlement.

## Persona red flags

Archetype from `.impeccable.md` Users. Jordan, Riley, and Casey are the checkout personas. Primary action: decide to pay ₱29 for the house plan.

### House owner: "Luz"

Boutique owner, preparing a collection, needs the vendor area to feel trustworthy enough to pay.

- The sidebar already says **House plan · Active** in the gold-soft pill while the price stage still says "Subscribe with PayMongo."
- Cue 01's checkmark is the platform fee. Cue 03's title is "Storefront placement"; the body says membership does not jump the line. The checklist beside the button shows the title only.
- "Pro Vendor unlocks unlimited listings" and, once active, "List freely and accept reservations," sit on a page whose publish rights in `buildCapabilities` come from approval and payout details.
- The only prepaid sentence is the approved fine print under the button. The price itself says "/ month."

### Confused first-timer: "Jordan"

- The first screen's largest words are "Snap into the house," "Run the house," or "You're in the cast," then "Call sheet" and "Six cues." The pay label is "Subscribe with PayMongo" and, while the request runs, "Opening PayMongo…". The page never says what PayMongo is.
- Unapproved layout header prints `NONE`, `PENDING`, or `REJECTED`. The page chip says Apply, Review, or Resubmit.
- If checkout cannot start, the only feedback in source is `toast.error`. The price stage returns to the same button with no inline reason.

### Deliberate stress tester: "Riley"

- Reject any one of the three reads: the page still ends `loading` and shows the upsell, the "Apply" chip, or 10%.
- Pay again after a failed active-read: `createCheckout` will open another session, and a paid sync extends the row by 30 days.
- Amount mismatch stays `PENDING`. After the return page stops retrying, the copy is "You can leave. Membership starts when PayMongo confirms the ₱29 payment."
- Cancel is the clear edge: "No charge was made. Membership starts after the ₱29 payment." "View membership" then loads the upsell with none of that sentence.
- An expired membership is the same screen as never having paid. `getMySubscription` only returns an active or trialing row with `end_date` still in the future, and this page has no lapsed branch.

### Distracted mobile user: "Casey"

- Below the `lg` grid, `PlanUpsell` stacks the six cue cards first and the price stage second. The coral button is `h-12 w-full` once Casey reaches it. The hero's ₱29 chip has no button.
- `window.location.assign` leaves the house. This page stores no "checkout in progress" note. A fresh pending checkout can be resumed for 50 minutes (`CHECKOUT_TTL_MS`); the page does not say that.
- Hero sparkles are `max-sm:hidden`. The looping sparkle on the price stage is not.

## All findings

16 findings. P0: 0. P1: 5. P2: 10. P3: 1.

| ID | P | H | Where | What | Fix |
|---|---|---|---|---|---|
| F1 | P1 | 1, 5 | `SubscriptionPage` `load`; `handleSubscribe`; `PayMongoSubscriptionService.createCheckout` | `Promise.allSettled` swallows a bad subscription, profile, or fee read. Null subscription renders the upsell. Default status is `NONE`. Default fee is 10%, and cue 01 says that number matches admin settings. Checkout does not refuse an existing membership; a paid sync adds 30 days. | Block the pay CTA until the subscription read fulfills. Inline retry on failure. Never present the 10% fallback or `"NONE"` as live facts. |
| F2 | P1 | 1, 4 | `vendor/layout.tsx` sidebar and mobile header; unpaid hero | Gold-soft **House plan · Active** follows approval, including when this page is asking for ₱29. | Use the gold-soft pill for a paid `ACTIVE` membership. Name approval as approval. |
| F3 | P1 | 2, 10 | Hero chip, price stage, approved fine print, `ActiveMembership` dates and support note | "Per month," "/ month," "30 days," "Pay again," "Renewal date," and "billing period" describe one prepaid `periodDays: 30` plan. Applicants do not see the 30-day sentence. The active view hides ₱29. The support note assumes a recurring bill. | One line under the price for every unpaid vendor: prepaid 30 days, does not renew, pay again to add 30 days. Label `end_date` "Access ends." |
| F4 | P1 | 2, 6 | `planCues`; price-stage checklist; active and unpaid hero copy; `VendorService.buildCapabilities`; unmounted `subscriptionMiddleware` | Fee and "Storefront placement" are checked like perks. Copy says the plan unlocks listings and reservations. Publish and accept-reservation flags come from approval plus a payout method. The subscription middleware is not imported. | Split "You pay" from "What payment changes." Check off only gated benefits. Put "does not jump the line" on the checklist row. |
| F5 | P1 | 9, 3 | `handleSubscribe`; `subscription/return/page.tsx`; `settlePayMongoReturn`; `syncCheckout` | Start failure is `toast.error` only. Return outcomes are lost on "View membership." Amount mismatch and exhausted sync errors settle to "Not confirmed yet," which says they can leave and that membership starts when PayMongo confirms ₱29. | Inline error and retry on the price stage. Failed view for mismatch and sync errors, with the reference. Persist the outcome on this route until dismiss. |
| F6 | P2 | 3, 10 | Price-stage button and fine print | The button says "Subscribe with PayMongo" and then assigns `checkoutUrl`. The 30-day line-item description exists on the gateway payload. Applicants see a separation sentence, not the charge terms. | Under the button, before the click: they will continue on PayMongo to pay ₱29 for 30 days, and membership starts after payment. |
| F7 | P2 | 4 | `ActiveMembership` status pill | Paid state is emerald "Plan active" or amber "Trialing," with a check icon. The brand's active plan signal is the gold-soft pill. Trial vs active is also color. | Use the gold-soft **House plan · Active** pill for `ACTIVE`. Keep "Trialing" as text, with a non-color marker. |
| F8 | P2 | 6 | Price-stage checklist; active "What's included" | Both lists render `cue.title` only. "Storefront placement" loses "Membership does not jump the line." The fee title remains a checked row. | Make each checklist line the full decision sentence, or drop the duplicate list and keep the cards. |
| F9 | P2 | 8 | Hero, chips, call sheet, cue 01, price blurb, checklist | The fee percent is a chip, a paragraph, a numbered card with body copy, a price-stage sentence, and a checkmark. The six titles exist as cards and again as checks. | State the fee once, as a cost under ₱29. Keep a single list of benefits. |
| F10 | P2 | 4 | `PlanUpsell` secondary link; `ActiveMembership` aside | Pending and unpaid, the secondary link is "Back to overview." Pending and paid, the aside says "Complete boutique review" and the button says "Prepare drafts," linking to `/vendor/inventory`. | Match the button to the sentence: review status for pending, application for none/rejected, inventory for approved. |
| F11 | P2 | 1 | Page `loading` branch; `vendor/layout.tsx` loading shell | The page skeleton is three bars. The layout shell, shown while auth and profile load, is an inventory grid of costume-card skeletons on every vendor route, including this one. | One subscription-shaped skeleton: hero, price stage, cue list. |
| F12 | P2 | 1 | `animate-fade-up`, `.subscription-cue:hover`, `.hover-snap`, price-stage `Sparkle` | `fadeUp` starts at opacity 0 with `both`. Cue hover and the pay button use transform. The price-stage sparkle loops (`animated` defaults true). None of these classes are in a `prefers-reduced-motion` block. The return route's `.paymongo-wait-rail` is. | Under reduced motion, disable those animations and do not leave the hero at opacity 0. |
| F13 | P2 | 2, 4 | Unapproved `vendor/layout.tsx` header | The header pill prints `NONE`, `PENDING`, or `REJECTED`. The page chip says Apply, Review, or Resubmit. | Use the same words in the header as on the page. |
| F14 | P2 | 6 | `getMySubscription`; unpaid hero when the result is null | A lapsed row is filtered out (`end_date` must be in the future). The page then uses the first-time headlines. No ended date is shown. | When a lapsed membership exists, say access ended and that ₱29 adds 30 days. That needs the lapsed row in the response; this page cannot invent it from null. |
| F15 | P2 | 10 | `ActiveMembership` "Need a change?" | Cancel and modify are a `mailto:support@snapcos.com` paragraph. It is also cue 06, "Email support." The sentence says changes wait until the end of the billing period. | Say how to add 30 days (the pay button, when unpaid) and that support cannot show a charge the service does not schedule. Keep the address. |
| F16 | P3 | 4 | Hero `role="list"`; subscribe `<button>` class list | The status group is `role="list"` on a wrapper of `div`s, with no `listitem`. The pay button sets no `focus-visible` ring in its class list. Focus appearance was not measured. | Use `ul`/`li` or drop the list role. Add a visible `:focus-visible` ring on the coral button. |

## Questions skipped: delegated summary run.
