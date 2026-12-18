⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/vendor/subscription/return`
- Page: `apps/web/src/app/vendor/subscription/return/page.tsx`
- Stage: `apps/web/src/components/payments/PayMongoReturnStage.tsx`
- Settlement: `apps/web/src/lib/paymongoReturnView.ts`
- Shell: `apps/web/src/app/vendor/layout.tsx` (approved vendors get the vendor sidebar; applicants get the vendor-house header). Storefront navbar is hidden: `ConditionalNavbar` returns null for `/vendor` and `/vendor/*`.
- Sibling checked for consistency only: `apps/web/src/app/payments/paymongo/return/page.tsx`
- Brand context: `.impeccable.md`
- Method: source reading only. No detect CLI, no dev server, no browser. Nothing below is a live observation.

Intended PayMongo redirect, from `PayMongoSubscriptionService.returnUrl`: `/vendor/subscription/return?result=success|cancel&ref=<reference>`. Reference shape from `newReference()` is `sub` plus 32 hex characters. Sync is `POST /api/subscriptions/sync` via `syncSubscriptionCheckout`. The service returns `PAID`, `FAILED`, or `PENDING`. Expired PayMongo sessions are stored as `FAILED`. Amount mismatch, reference mismatch, and a checkout row with no session id return `PENDING` and do not activate membership.

### How the page settles (from source)

| Arrival | What the UI commits to |
| --- | --- |
| `result=cancel`, sync `PENDING` or `FAILED` | Initial state `cancelled`. Effect keeps `cancelled` and does not poll. |
| Any `result`, sync `PAID` | `paid`. A cancel redirect still becomes `paid` when sync says the money was collected. |
| `result=success` (or anything other than cancel), sync `PENDING`, retries left | Stays `confirming` and polls. |
| Same, retries exhausted | `pending`. |
| Sync `FAILED`, and `result` is not `cancel` | `failed`. Includes expired sessions. |
| Sync throws, retries left | Stays `confirming`. |
| Sync throws, retries exhausted, `result=failure` | `failed`. |
| Sync throws, retries exhausted, any other `result` | `pending`. |
| No `ref`, `result=cancel` | `cancelled` without a sync. |
| No `ref`, `result=failure` | `failed` without a sync. |
| No `ref`, any other `result` including `success` and null | `pending` without a sync. |
| `?preview=` | Development only. Production ignores it and runs the real path. |

Polling: `canRetry` is `attempts + 1 < 5`, then `setTimeout(..., 2000)`. That is up to five sync calls with a 2-second gap between calls. The view stays `confirming` until a call returns `retry: false`. `response.subscription` is never read.

Suspense fallback is hardcoded to the confirming stage (no reference). Initial React state is `cancelled` only when `result=cancel`; every other non-preview arrival starts as `confirming` until the effect settles.

### Copy and cues the vendor can actually get

| View | Title | Body | Cues | Action |
| --- | --- | --- | --- | --- |
| confirming | Confirming your payment | This usually takes a moment. | 01 Payment sent (done), 02 Waiting on PayMongo (now + animated rail), 03 Membership has not started (later) | Muted text link, "View membership" |
| paid | Membership confirmed | Pro Vendor is active for 30 days. Pay again before it ends to add another month. | All three done, third label "Membership is active". No rail. | Coral button, "View membership" |
| failed | Payment didn't go through | Try again from the membership page. | 01 Payment sent (done), 02 Payment not completed (now + rail), 03 Membership has not started (styled done) | Coral button |
| pending | Not confirmed yet | You can leave. Membership starts when PayMongo confirms the ₱29 payment. | Same three cues and rail as confirming | Coral button |
| cancelled | Checkout cancelled | No charge was made. Membership starts after the ₱29 payment. | No cue list | Coral button |

`href` is always `/vendor/subscription`. When `ref` is present it is printed under the label "Payment reference".

## Design Health Score

**23 / 40**

Cognitive load: **moderate** (2 of 8 checklist items fail).

| Check | Result | Why |
| --- | --- | --- |
| Single focus | Fail | While `VendorLayout` is still resolving auth or `getVendorProfile`, every vendor route including this one renders the overview skeleton: KPI chips, filter chips, costume-card grid. The payment result is not on screen yet. |
| Chunking | Pass | Title, three cues, one action, optional reference. Each group is within four items. |
| Grouping | Pass | `gap-12` / `gap-6` / `gap-8` separate the headline, the cue list, and the action. |
| Visual hierarchy | Pass | Display title at `text-5xl` / `md:text-6xl`, muted body, then cues, then one action. |
| One thing at a time | Pass | The stage asks the vendor to read one outcome and take one exit. |
| Minimal choices | Pass | One action on the stage. |
| Working memory | Fail | Confirming and failed copy omit Pro Vendor and ₱29. Paid copy never shows the `end_date` the sync payload already carries. The sidebar pill "House plan · Active" is approval status and sits beside a stage that may say membership has not started. |
| Progressive disclosure | Pass | The reference is secondary. Dev preview is compiled out of production. |

| # | Heuristic | Score | Notes from source |
| --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | Five titles, `role="status"` `aria-live="polite"` on the headline block, numbered cues, reduced-motion rail. The layout skeleton, the shared rail on failed and pending, and unread `subscription` data leave major gaps. |
| 2 | Match between system and real world | 3 | "No charge was made", "You can leave", "Payment didn't go through", and ₱29 are plain. "PayMongo" matches the checkout they just left. "Membership", nav "Subscription", and sidebar "House plan" are three names for overlapping ideas. |
| 3 | User control and freedom | 2 | Every view links to `/vendor/subscription`. Confirming makes that exit a 10px muted link. A logged-out session is sent to `/login` with no `next`, so this URL is not preserved. |
| 4 | Consistency and standards | 2 | Same stage, poll, and settlement helper as the reservation return. Vendor surface (eyebrow, `max-w-[1200px]` column, gold status, `hover-snap` coral CTA) is absent. Reservation return also reads `id`; this page reads only `ref`. |
| 5 | Error prevention | 3 | Cancel stays cancelled while unpaid. `PAID` wins over a cancel redirect. Preview cannot run in production. Retries are capped. |
| 6 | Recognition rather than recall | 2 | Reference is reprinted when `ref` exists. Price appears on cancelled and pending. Plan name appears on paid. Failed, confirming, and the renewal date still have to be remembered. |
| 7 | Flexibility and efficiency | 2 | One exit is the right shape for a return screen. There is no copy control on the reference and no date to scan on success. The poll cannot be skipped except by the quiet link. |
| 8 | Aesthetic and minimalist design | 3 | One left-aligned column, `max-w-xl`, no cards, no icons-on-headings. The block does not fill the vendor main, so `bg-background` sits on `bg-muted/40`. |
| 9 | Recognize, diagnose, recover | 2 | Failed names the miss and points at the membership page. Exhausted sync errors and amount-mismatch `PENDING` use the pending sentence that says membership will start when PayMongo confirms. |
| 10 | Help and documentation | 2 | Each settled sentence is short and local. This screen has no support address. The membership page does (`support@snapcos.com`). |

Scores use the rubric's 0–4 heuristic scale. Named score bands live in impeccable `critique.md`, which was not in the provided rubric, so this report does not assign a band label.

## Design specificity

**2 / 4.** The stage is a product surface, and it is also a generic payment interstitial with vendor nouns swapped in.

It uses the implemented system: Fraunces via `font-display`, Plus Jakarta Sans as the body, coral `--primary` (`oklch(0.68 0.16 28)`) for cue numbers and the settled button, curtain-black foreground, 16ch / 36ch measures, uppercase tracked micro-labels. `.impeccable.md` still names Host Grotesk and Source Sans 3; `apps/web/src/app/layout.tsx` loads Fraunces and Plus Jakarta Sans. This route follows the code, not the written font names.

It misses the vendor patterns that page is supposed to sit inside. `.impeccable.md` asks for an eyebrow, cream cards on `page-bg` / `bg-muted/40`, coral pill CTAs, and visible vendor state. The membership page does that ("Vendor House · Membership", "Pro Vendor", ₱29, gold and coral status chips). This return stage has no eyebrow, no card, no sparkle, no gold, and no `hover-snap`. The reservation return uses the same component with reservation nouns. Consistency with that sibling is high. Specificity to the vendor house is low.

## Overall impression

A vendor coming back from PayMongo gets a quiet, large-type status column with one way back to membership. The settlement helper is careful: cancel is not failure, a collected payment is not thrown away because the redirect said cancel, and the wait is capped. The screen around that helper works against the moment. The first paint of the vendor shell is an inventory skeleton. Failure and "you can leave" still show the waiting rail. Success always says "active for 30 days" and drops the end date the API returned. The shell's "House plan · Active" pill can read as a paid plan while the stage says membership has not started.

## What's working

1. **Settlement matches the money states the backend actually returns.** `settlePayMongoReturn` keeps a cancel redirect on `cancelled` while status is `PENDING` or `FAILED`, and switches to `paid` when status is `PAID`. Tests in `paymongoReturnView.test.ts` lock those cases. The stage then changes the title, the body, and whether the exit is a quiet link or a coral button.
2. **The column is restrained.** One `h1`, one short paragraph, at most three cues, one action, and the reference only when `ref` is in the query. The headline block is a polite live region. The rail is `aria-hidden` and stops under `prefers-reduced-motion: reduce`.
3. **The designed redirect round-trips the reference.** Subscription `returnUrl` sets `result` and `ref`. The stage prints that `ref` with `break-all` under "Payment reference", so the vendor can see the id they would need if they contact support. The reservation return does the same with its own reference.

## Priority issues

### F1 — P1

**What:** `VendorLayout` shows the overview skeleton on this route until auth and `getVendorProfile` finish. The skeleton is a house header, KPI chips, filter chips, and a costume-card grid inside `main`.

**Why:** This URL exists to answer "did the ₱29 membership go through?" The first structure in the shell is the collection dashboard. The return stage mounts only after that loading flag clears.

**Fix:** When `pathname` is `/vendor/subscription/return`, render the confirming stage (or a single headline skeleton) as the layout fallback. Keep the costume-grid skeleton on overview and inventory.

### F2 — P1

**What:** Failed and pending still look in progress, and several non-success sync results share the pending promise. `cuesFor` sets failed step 2 to `now`, which renders `.paymongo-wait-rail`. Pending uses the same three cues and the same rail as confirming. After retries, a thrown sync becomes `pending` unless `result=failure`. The service also returns `PENDING` for amount mismatch, reference mismatch, and a missing session id, without activating membership. Pending copy says: "You can leave. Membership starts when PayMongo confirms the ₱29 payment."

**Why:** The rail is the waiting signal. On failure the payment is finished and unsuccessful. On exhausted errors and amount mismatch the source does not say membership will start. The headline and the cue list disagree, and the live region only wraps the headline.

**Fix:** Use the rail only for `confirming`. Failed step 2 should be a static terminal cue, and "Membership has not started" should use the later (muted) treatment. Add copy for exhausted errors and for a sync that stays `PENDING` because of mismatch: confirmation did not finish, membership is not active, show the reference, go to the subscription page to check. Keep the "you can leave, PayMongo may still confirm" sentence for a clean `PENDING` after a real open checkout.

### F3 — P2

**What:** Paid copy is a fixed sentence: "Pro Vendor is active for 30 days. Pay again before it ends to add another month." `syncSubscriptionCheckout` returns `subscription`, including `end_date`. The page reads `response.status` only. `extendMembership` adds 30 days onto an existing future `end_date` when the row is still active.

**Why:** A first purchase is roughly a 30-day term. A renewal's remaining term is the old end plus 30 days. The sentence reads as the whole remaining term. The membership page already formats start and renewal dates; this screen never does.

**Fix:** When `status` is `PAID` and `subscription.end_date` is present, name Pro Vendor and that date. Use the 30-day sentence only when the payload has no end date.

### F4 — P2

**What:** The stage says "membership". The vendor nav item is "Subscription". The approved sidebar pill is "House plan · Active", and that pill tracks `vendorStatus === "APPROVED"`, not the subscription. Confirming body is "This usually takes a moment." Failed body is "Try again from the membership page." Neither repeats Pro Vendor or ₱29. Cancelled and pending do name ₱29.

**Why:** A vendor who just left PayMongo has to remember the product and the price on the two states where anxiety is highest. An approved house can show a gold "House plan · Active" pill next to "Membership has not started."

**Fix:** Put an eyebrow on the stage: "Vendor House · Membership". Repeat "Pro Vendor · ₱29" in the confirming and failed bodies. Label the action "View subscription" so it matches the nav item. Leave the gold pill as approval copy; do not reuse "plan" for it on this screen.

### F5 — P2

**What:** During `confirming`, the only stage exit is a `text-[10px]` muted underline link with no `h-11` target and no `focus-visible` ring (the settled states use `buttonVariants`, which include a ring and an `h-11` override). `VendorLayout` sends a missing session to `router.replace("/login")` with no `next`.

**Why:** The wait is the state where someone on a phone, or someone whose session died on the PayMongo hop, needs a reliable way back. The quiet link is a 10px line. Login does not bring them back to `result` and `ref`.

**Fix:** Keep the confirming action visually secondary and give it a 44px target plus the same focus ring as the button. When redirecting to login from a vendor path, pass `next` set to the current path and query, including `/vendor/subscription/return`.

## Persona red flags

Personas are the rubric's Jordan, Riley, and Casey, plus the boutique vendor described in `.impeccable.md` (curated-collection owner, needs the vendor area to feel trustworthy and operationally clear). Walkthrough is the return from PayMongo, judged from the source states above.

### Confused first-timer: "Jordan"

- Confirming and failed never say "Pro Vendor" or "₱29". Jordan has to remember which charge just finished.
- Pending and confirming share the cue list "Payment sent / Waiting on PayMongo / Membership has not started". The titles differ ("Confirming your payment" vs "Not confirmed yet") and the button chrome differs. The steps do not say which one allows leaving.
- "View membership" and the nav label "Subscription" are different words for `/vendor/subscription`.
- "House plan · Active" in the sidebar can be read as the payment having worked.

### Deliberate stress tester: "Riley"

- Open the route with no `ref` and `result=success`: no sync runs, and the view becomes `pending`, whose body still says membership starts when PayMongo confirms the ₱29 payment.
- Amount mismatch and reference mismatch stay `PENDING` in the service and land on that same sentence after the poll.
- A thrown sync on `result=success` also lands on `pending` after five attempts. `result=failure` lands on `failed`. Two error shapes, two different promises.
- Suspense fallback is confirming even when `result=cancel`. Initial state is confirming when `result=failure`, until the effect runs.
- Refresh mid-poll depends on `result` and `ref` still being in the URL. The designed redirect has both. A login bounce that drops the query does not.
- The reservation return accepts `ref` or `id`. This page accepts `ref` only. The subscription `returnUrl` sets `ref`, so the designed redirect is covered; a bare `id` is treated as a missing reference and follows the no-ref table.

### Distracted mobile user: "Casey"

- Approved vendors on a small viewport get a 64px bar (`h-16`) above the stage, then the status column. The confirming exit is a text link, not an `h-11` control. Settled actions are `h-11` (44px at the default root size) and left-aligned in the column, in document flow after the cues.
- Leaving for PayMongo and coming back replays the vendor profile load, which is the overview skeleton, before the status column.
- Pending copy says they can leave. The cue rail keeps animating, so a glance still says "waiting."

### Boutique vendor (from `.impeccable.md` Users)

- The membership page they started from is theatrical and specific ("Run the house", Pro Vendor, ₱29, call sheet). The return they land on is a bare status column with no eyebrow and no next cue for the house (inventory, application, overview).
- Success does not show the renewal date the membership page treats as the operational fact.
- Trust copy slips on the unresolved path: the pending sentence promises that membership starts, including when the source has not confirmed a payable checkout.

Alex (power user) and Sam (keyboard / screen reader) were not the primary walkthrough. Their source-specific flags are F5 (no accelerator other than the quiet link; reference is not selectable as a control) and F11 (failure exposes `aria-current="step"` on a terminal cue; the live region omits the cue list).

## All findings

| ID | Sev | Area | Finding | Source |
| --- | --- | --- | --- | --- |
| F1 | P1 | Status | Return route uses the overview/costume skeleton until vendor profile loads. | `vendor/layout.tsx` loading branch, shared by all `children` |
| F2 | P1 | Status, recovery | Failed and pending render the confirming rail. Exhausted thrown syncs, and service-level `PENDING` that will not activate (amount mismatch, reference mismatch, no session id), use copy that says membership starts when PayMongo confirms. | `PayMongoReturnStage` `cuesFor`; `settlePayMongoReturn`; `PayMongoSubscriptionService.syncCheckout` |
| F3 | P2 | Status, recognition | Paid body is always "active for 30 days". Sync `subscription.end_date` is ignored. Renewals extend an existing end by 30 days. | `viewCopy`; `syncSubscriptionCheckout`; `extendMembership` |
| F4 | P2 | Language, recognition | "Membership" vs nav "Subscription" vs sidebar "House plan · Active". Confirming and failed omit Pro Vendor and ₱29. | Return `viewCopy`; `BASE_NAV`; `statusMeta` / gold pill; subscription page price chip |
| F5 | P2 | Control, mobile, keyboard | Confirming exit is a 10px muted link. Logged-out vendor layout replaces to `/login` with no `next`. | `PayMongoReturnStage` waiting branch; `VendorLayout` `router.replace("/login")` |
| F6 | P2 | Brand, layout | Stage is a full-bleed `max-w-xl` `bg-background` block with `min-h-[36rem]`. `flex-1` does not grow it, because `main` is not a flex column. Remainder of `main` is `bg-muted/40`. No vendor eyebrow, card, or `hover-snap`. Membership page uses `max-w-[1200px]` and those patterns. | `PayMongoReturnStage`; `vendor/layout.tsx` `main`; subscription `page.tsx` |
| F7 | P3 | Status | Suspense fallback is always confirming. Non-cancel initial state is confirming, so `result=failure` shows confirming until the effect sets `failed`. | `SubscriptionReturnFallback`; `useState` initializer |
| F8 | P3 | Consistency | Reservation return reads `ref` or `id`. This page reads `ref` only. Designed subscription redirect sets `ref`. | Both return pages; `PayMongoSubscriptionService.returnUrl` |
| F9 | P3 | Status | Every non-cancelled view marks "Payment sent" done, including the initial confirming paint and the no-ref pending path, before any sync result. | `cuesFor` default and pending/failed/paid branches |
| F10 | P3 | Craft | Settled action is `text-[10px]` uppercase. Membership CTAs are `text-xs`, `hover-snap`, and `shadow-coral`. This button uses `buttonVariants` size `lg` plus `h-11` and does not add `hover-snap` or `shadow-coral`. | `PayMongoReturnStage`; subscription `page.tsx` subscribe button |
| F11 | P3 | Accessibility | `aria-current="step"` follows `state === "now"`, so the failed cue "Payment not completed" is announced as the current step while the rail animates. `aria-live` wraps the title and body only. | `PayMongoReturnStage` status div and cue `li` |
| F12 | P3 | Brand context | Written context names Host Grotesk and Source Sans 3. The app loads Fraunces (`--font-display`) and Plus Jakarta Sans (`--font-sans`). This page uses those implemented tokens. | `.impeccable.md`; `apps/web/src/app/layout.tsx` |

No P0. The five views do diverge in title and body once the effect settles, and the `PAID` / cancel rules are explicit. The harms above are wrong first paint, wrong in-progress signal, and copy that over-claims an unresolved or renewed membership.

## Questions skipped: delegated summary run
