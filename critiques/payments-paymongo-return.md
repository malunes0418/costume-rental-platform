⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

Renter payment return at `/payments/paymongo/return`.

- Page: `apps/web/src/app/payments/paymongo/return/page.tsx`
- Stage: `apps/web/src/components/payments/PayMongoReturnStage.tsx`
- Settlement: `apps/web/src/lib/paymongoReturnView.ts` (covered by `paymongoReturnView.test.ts`)
- Chrome: `apps/web/src/app/layout.tsx` plus `ConditionalNavbar` → storefront `Navbar`. `MessengerDock` mounts for a signed-in non-admin renter when a thread is already docked.

The checkout service builds this URL with `result=success|cancel` and `ref`. The page also accepts `id` as a reference alias. `result=failure` is handled in the settler and its tests; the rental return URL builder does not emit it.

Judged from source. No dev server, no browser, no detector.

### Outcome states

`settlePayMongoReturn` maps the sync result. The page polls only when a reference exists and the settler returns `retry`. That happens for `PENDING` and for a thrown sync, and only when `result` is not `cancel`. `canRetry` is `attempts + 1 < 5`, then the next call waits 2000ms. Five syncs, four gaps. While a retry is pending, `setView` is not called, so the screen stays on its initial view.

| View | How the source gets there | What the screen says | What the timeline does |
|---|---|---|---|
| Success `paid` | Sync `status === "PAID"`, including when `result` is `cancel` | Title "Payment confirmed". Body "The vendor reviews the reservation next." | Three steps, all `done`: "Payment sent", "PayMongo confirmed", "Reservation marked paid". No rail. Filled "View reservations" to `/reservations`. |
| Pending `pending` | Fifth `PENDING`; or retries exhausted on a thrown sync when `result` is not `failure`; or no `ref`/`id` when `result` is not `cancel` or `failure` | Title "Not confirmed yet". Body "You can leave. The reservation updates when PayMongo confirms the payment." | Same three steps as confirming. Step 2 is `now` and plays `.paymongo-wait-rail`. Step 3, "Reservation not marked paid", is `later`. Filled button. |
| Failure `failed` | Sync `FAILED` when `result` is not `cancel` (no retry). Or `result=failure` after retries are exhausted. | Title "Payment didn't go through". Body "Try again from your reservations, or upload a receipt." | "Payment sent" is `done`. "Payment not completed" is `now` and plays the rail. "Reservation not marked paid" is `done`. Filled button, same href and label. |

`cancelled` is a fourth view. `result=cancel` paints it on the first render, skips the poll, and the settler keeps it unless the sync returns `PAID`. Copy is "Checkout cancelled" / "No charge was made." The timeline is omitted. `FAILED` after a cancel redirect uses this same copy; the tests require that.

The first render is `confirming` ("Confirming your payment" / "This usually takes a moment.") unless `result` is `cancel`. The effect then replaces it. A missing reference never calls sync; the effect settles straight to `pending`, `failed`, or `cancelled`.

`syncPayMongoCheckout` returns `{ status, payment }`. `payment` carries `amount`, `reservation_ids`, and `provider_status`. The page reads `status` only. Server `PENDING` also covers `AMOUNT_MISMATCH` and `REFERENCE_MISMATCH` (`PayMongoCheckoutService.syncPayment`). Amount mismatch saves a note and does not approve the payment.

## Design Health Score

**21/40 — Acceptable.** Significant gaps on a screen where the renter is deciding whether the money moved. Band: 20–27 (50%+), Acceptable. Computed from Assessment A only.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 2 | F1, F4, F10 → 3. Five titles exist, and the headline block is `aria-live`. Confirming and pending share one timeline, the rail keeps running after the wait is over, and a failed check wears the pending sentence. |
| 2 | Match between system and real world | 2 | F5, F2 → 3. Outcome titles are plain. The timeline's actor is PayMongo, and the steps talk like a ledger. |
| 3 | User control and freedom | 3 | F6, F7 → 4. Every state has a way to `/reservations`, and the navbar is a full exit. The wait-state exit is a 10px link. |
| 4 | Consistency and standards | 2 | F3, F8 → 3. The sibling membership return states its price. This return does not. Failure steps use the done color. The coral CTA label fails token contrast. |
| 5 | Error prevention | 2 | F1, F11 → 3. `PAID` beats a cancel redirect, and a slow pending result is polled before it is declared. "Payment sent" as a finished step, and amount-mismatch hidden inside `PENDING`, teach the wrong conclusion. |
| 6 | Recognition rather than recall | 2 | F2 → 3. The outcome word and the raw reference are on screen. The costumes, the house, and the pesos are not. |
| 7 | Flexibility and efficiency | 2 | F2, F12 → 3. One path fits a return URL. The button always opens the whole reservations list, and cancel has no resume. |
| 8 | Aesthetic and minimalist design | 3 | F10, F6 → 4. The stage is sparse and left-aligned. The storefront navbar and the rail on a finished failure add noise. |
| 9 | Error recovery | 2 | F3, F4, F12 → 3. Failure names two recoveries. The control is a third destination. Pending has no retry. Cancel has no resume. |
| 10 | Help and documentation | 1 | F5, F13 → 2. Nothing explains whether a pending return has captured money. The reference is not labeled as something to give support. |
| **Total** | | **21/40** | **Acceptable** |

### Cognitive load

Checklist failures: **4. High.** 0–1 low, 2–3 moderate, 4+ high.

- Single focus: fail. Sticky storefront navbar keeps search, messages, notifications, cart, theme, and account above the only task. That row is a decision point with more than four visible choices.
- Chunking: pass. Three steps and one action.
- Grouping: pass. Headline, timeline, and action are separate stacks (`gap-5`, `gap-6`, `gap-12`).
- Visual hierarchy: fail on pending and failure. The headline is the largest type, then coral step numbers and a pulsing rail argue with it.
- One thing at a time: fail on failure. The sentence offers "try again" and "upload a receipt". The control is "View reservations".
- Minimal choices: pass on the stage. One action.
- Working memory: fail. Amount, house, and costumes have to be remembered from checkout.
- Progressive disclosure: pass inside the stage.

### Emotional journey

The peak is the handoff back from checkout: did the money leave, and is the costume held? The end of that peak is this screen.

Success ends on a large "Payment confirmed", then a flat line about vendor review. There is no receipt, no pesos, no costume. Relief has nothing to land on. Pending stretches the anxiety: the title says it is not confirmed, the body says leave, and the rail still performs a wait. "Payment sent" as a finished step is a false peak in the middle of that wait. Failure stays calm, which matches a trustworthy house, and still looks in progress, so the end emotion is uncertainty. Cancel is the one clean ending: "No charge was made.", with the timeline removed.

## Design specificity

**Category-interchangeable payment interstitial, wearing this storefront's type and coral.**

The stage is a left-aligned column, `max-w-xl`, display headline at `text-5xl` / `md:text-6xl`, a 36ch sentence, and a numbered 01–03 timeline. That is more particular than a centered checkmark card. It is the same component the membership return uses. `subject="reservation"` changes one label ("Reservation marked paid" / "Reservation not marked paid"). Nothing on the screen names a costume, a house, a rental date, or "Pay by house", which is the locked cart frame in `.impeccable.md`. The processor is the actor in the timeline.

The page inherits the live layout faces: Fraunces (`--font-display`) and Plus Jakarta Sans (`--font-sans`) from `layout.tsx`. The written north star names Host Grotesk and Source Sans 3. This return did not invent that split; it also does not add a rental-specific frame the global fonts could sit inside.

Deterministic scan: not run. Visual overlay: not run. No detector counts are claimed.

## Overall impression

The skeleton is the right one for a high-stakes return: one headline, one sentence, three steps, one way out, a tested settler, and a live region. The words and the step colors then tell the renter a smoother story than the settler knows. Success withholds the charge. Pending and failure reuse the "still waiting" rail. A sync that could not be checked, a return link with no reference, and a server `PENDING` that means the amount did not match all arrive in the same calm "you can leave" sentence.

The biggest opportunity is to make the three outcomes look and read as three different facts: paid (here is what was charged), still open (here is what we are waiting on), and stopped (here is the one next action).

## What's working

1. **The stage is quiet.** `PayMongoReturnStage` is a single left-aligned column on `bg-background`. Headline, sentence, timeline, and action are spaced apart. Body copy is capped around 36ch. There is no card, no icon badge, and no second headline repeating the first. On a payment return, that restraint is the right volume.

2. **The settler protects the dangerous edges.** `PAID` wins over a cancel redirect, so a renter who backed out after the charge still lands on "Payment confirmed". A cancel redirect does not poll. `FAILED` settles on the first response. `prefers-reduced-motion` sets `.paymongo-wait-rail` to a static line. The title and body sit in `role="status"` with `aria-live="polite"`.

3. **Cancel tells the truth in one line.** "No charge was made." The cue list is empty, so a voluntary exit does not display a half-finished charge. That is the emotional beat the other states are missing.

## Priority issues

### F1 · P1 — "Payment sent" is already done while the payment is still unconfirmed

**What:** For `confirming` and `pending`, `cuesFor` marks "Payment sent" as `done` (coral numeral, full-contrast label) and "Waiting on PayMongo" as `now`. Both views share that list. `done` is also the style used when the payment actually succeeded.

**Why it matters:** A renter who just paid is looking for permission to stop worrying. A finished first step grants that permission before `status` is `PAID`. After the poll ends, the timeline does not change, so "Not confirmed yet" is easy to miss under a list that already looks complete.

**Fix:** Until `paid`, label step 1 "Returned from checkout" and keep it `now` or a neutral waiting state. Reserve `done` and the words "Payment sent" for `paid`. Give `pending` its own third line, such as "Still waiting", with the rail removed (see F10).

### F2 · P1 — The charge the renter just made is not on the screen

**What:** The sync payload includes `payment.amount` and `payment.reservation_ids`. The effect passes only `response.status`. The CTA is always "View reservations" → `/reservations`. The membership return, on the same stage, puts "₱29" and the membership consequence in the sentence. This return, which moves a variable costume total, puts neither the amount nor the booking in the sentence.

**Why it matters:** Confirmation is the receipt. Without pesos, costume, and house, success does not prove which checkout completed. The renter has to remember the cart. The design principle is to show real rental facts and let trust lead.

**Fix:** On `paid`, `pending`, and `failed`, render the pesos from `payment.amount`, the reservation ids, and the costume or house name if the payload can supply them. Point the CTA at those reservations. Keep the raw `ref` as secondary support text.

### F4 · P1 — "You can leave" is also the copy when nothing was checked

**What:** With no `ref` or `id`, the effect calls `settlePayMongoReturn({ status: "error", canRetry: false })` and does not sync. Unless `result` is `cancel` or `failure`, the view becomes `pending`. The same view is used when all five sync attempts throw and `result` is not `failure`. The first render in both paths is still `confirming`, because that is the `useState` initial value. The pending sentence asserts that the reservation updates when PayMongo confirms.

**Why it matters:** A broken return link and a network or auth failure then read as a normal open payment. The renter is told to leave. Support hears "the site said it would update."

**Fix:** Add a distinct unresolved view: "We couldn't check this payment." If a reference exists, show it and offer a retry. If it does not, say the return link has no payment reference. Keep the pending sentence for a real `PENDING` from the server.

### F11 · P1 — An amount mismatch is presented as an ordinary wait

**What:** `syncPayment` returns `PENDING` for `AMOUNT_MISMATCH` and `REFERENCE_MISMATCH`, stores `provider_status`, and does not approve an amount mismatch. The page never reads `payment.provider_status` or `payment.notes`. After the poll, that response hits the same "Not confirmed yet / you can leave" view as a slow checkout.

**Why it matters:** This is the case where money and the reservation total disagree. The screen tells the renter to leave and wait for a confirmation the settler will not turn into `PAID` on this status.

**Fix:** When `provider_status` is `AMOUNT_MISMATCH` or `REFERENCE_MISMATCH`, show a stopped state: what was expected, that the booking was not marked paid, and the reference to give support. Do not use the leave-and-wait sentence.

### F3 · P1 — Failure looks like a wait, and the recovery is a different button

**What:** On `failed`, "Reservation not marked paid" has `state: "done"`, so the numeral is `text-primary` and the label is `text-foreground`, the same treatment as a completed success step. "Payment not completed" is `now`, which mounts the infinite rail. The body says to try again or upload a receipt. The only control is "View reservations".

**Why it matters:** The renter cannot tell stopped from still-processing, and cannot take the action the sentence names. Receipt upload lives on the reservations surface; this page does not link to it.

**Fix:** On failure, drop the rail, set the unpaid step to a stopped treatment, and put the recovery in the controls: primary "Try payment again", secondary "Upload a receipt", both aimed at the reservation that was just checked.

## Persona red flags

Primary person: a renter who just came back from checkout and needs to know whether the costume is paid for. Walked as Jordan (first time), Casey (phone, interrupted), Riley (edges), and Sam (keyboard and screen reader). `.impeccable.md` describes vendor users; this URL is the renter's return, so the vendor persona is the wrong reader here.

**Jordan.** The first line on success is clear. The timeline then says "PayMongo confirmed" and "Reservation marked paid", which Jordan cannot connect to a costume or a peso amount. On failure, Jordan reads "upload a receipt" and the button says "View reservations". On pending, "PayMongo" is an unexplained proper noun in the only reassurance sentence.

**Casey.** The wait is five syncs and four 2-second gaps. The stage exit during that wait is a 10px uppercase link, vertically centered in `min-h-[36rem]`, under a sticky navbar whose utility buttons are 2.25rem. The pending sentence says leaving is safe. The confirming sentence does not. Unmounting clears the timer, so following the link or the navbar stops the poll. A docked thread (`MessengerDock`, `lg` and up, bottom-right) can sit on top of a return the renter is trying to read one-handed.

**Riley.** Refresh starts the attempt counter at 0 again; the query string is the whole memory of the page. No `ref` and no `id` settles to the pending sentence without a sync. A thrown sync on `result=success` ends on that same sentence. `result=cancel` plus `PAID` correctly flips to paid. `AMOUNT_MISMATCH` does not. Riley can follow the tests for cancel-versus-paid and still be misled by the pending costume on a mismatch.

**Sam.** The live region announces the title and body only. Done versus later is coral versus muted, with `aria-current="step"` on the current item and no text for the other states. The rail is `aria-hidden`. The confirming link has no `focus-visible` ring; the filled link gets one from `buttonVariants`. Token math, not a screenshot: `text-primary-foreground` on `bg-primary` is about 3.0:1 in both themes, and the label is 10px (small text floor 4.5:1). Light-theme step numerals, `text-primary` on `--background`, are about 2.9:1 (large-text floor 3:1). Dark-theme numerals are about 6.3:1. Muted body copy clears about 6:1 on both canvases.

## All findings

15 findings. Priority issues above are F1, F2, F4, F11, and F3.

| ID | P | H | Where | What | Fix |
|---|---|---|---|---|---|
| F1 | P1 | 1 | `PayMongoReturnStage` `cuesFor` for `confirming` and `pending` | "Payment sent" is `done` before `PAID`. Both views share the list, so the end of the poll does not change the timeline. | Call step 1 "Returned from checkout" until `paid`. Use `done` and "Payment sent" only after `PAID`. Give pending its own last step. |
| F2 | P1 | 6 | `page.tsx` sync `.then`; stage CTA | `payment.amount` and `payment.reservation_ids` are discarded. Every state links to `/reservations` with the label "View reservations". The membership return states its price in the sentence. | Show pesos, reservation ids, and costume or house. Aim the CTA at those reservations. |
| F3 | P1 | 9 | `cuesFor` `failed`; `viewCopy` `failed`; stage action | The unpaid step is `done` (coral, foreground). The failed step plays the wait rail. Copy offers retry or a receipt; the control is "View reservations". | Stopped treatment, no rail. Primary "Try payment again", secondary "Upload a receipt", both for this reservation. |
| F4 | P1 | 1 | `page.tsx` missing-reference branch and `.catch`; `viewCopy` `pending` | No reference, and a thrown sync after five tries, use the pending sentence that says the reservation will update when PayMongo confirms. First render is still confirming. | Unresolved copy: couldn't check, with retry when a reference exists, and a missing-reference explanation when it does not. |
| F5 | P2 | 2 | Pending body; cue labels "Waiting on PayMongo", "PayMongo confirmed", "Reservation marked paid" | The processor and the ledger are the nouns. The renter's nouns are the costume and the house. | "Waiting for the payment to clear", "Payment confirmed", "Booking marked paid". Name the house when the payload has it. |
| F6 | P2 | 3 | `layout.tsx`, `ConditionalNavbar` | Login, register, admin, and vendor hide the navbar. This return keeps the full storefront bar: search, messages, notifications, cart, theme, account. A docked messenger can overlay on large screens. | Quiet chrome for this route: mark and one exit. Leave the dock closed on this URL. |
| F7 | P2 | 3 | Stage action link | During confirming, the exit is `text-[10px]` uppercase, muted, with no minimum height and no `focus-visible` ring. Terminal states keep that 10px label on the `h-11` button (`h-11` wins over `size="lg"` via `twMerge`). | Sentence-case label at `text-sm` or larger. Give the wait-state exit `min-h-11` and the same focus ring as the button. |
| F8 | P1 | 4 | Stage CTA; cue numerals; `globals.css` `--primary` / `--primary-foreground` | Filled label is primary-foreground on primary, about 3.0:1 at 10px, both themes. Light-theme numerals are primary on canvas, about 2.9:1. Dark-theme numerals are about 6.3:1. Body muted text clears about 6:1. Figures are token math, not a live sample. | Darken the CTA fill until the label clears 4.5:1, and darken light-theme step numerals until they clear 3:1. Keep the 10px label off the CTA (F7). |
| F9 | P2 | 6 | Cue list; `role="status"` wrapper | Done versus later is color alone. The live region wraps the title and body, not the list. `aria-current="step"` is set only on the current item. | Visually hidden "Done", "In progress", and "Not yet" on each step. Announce the new list when the view changes. |
| F10 | P2 | 1 | `cue.state === "now"` rail; `.paymongo-wait-rail` | The 2.2s infinite rail renders for confirming, pending, and failed. Pending copy says the renter can leave. Reduced motion already freezes the rail. | Play the rail only while `view === "confirming"`. Pending and failed get a static mark. |
| F11 | P1 | 5 | `page.tsx` status read; `syncPayment` amount and reference mismatch | Those mismatches return `PENDING` and are rendered as the ordinary wait. Amount mismatch does not approve the payment. | Read `provider_status`. Show a stopped, support-facing state for mismatch. Keep the wait sentence for a true open checkout. |
| F12 | P2 | 9 | `viewCopy` `cancelled`; `cuesFor` returns `[]` | Cancel says no charge was made and offers only "View reservations". A fresh pending checkout can still be resumed for 50 minutes (`CHECKOUT_TTL_MS`); this screen does not say the booking is unpaid or offer resume. | "The booking is still unpaid." Secondary action "Resume checkout" when the payment is still the open session. |
| F13 | P3 | 10 | Stage reference block | The query `ref` or `id` is shown as break-all text under a 10px "Payment reference" label. No copy control, and no line that says it is for support. | "Reference for support", with a copy control, under the outcome. |
| F14 | P3 | 8 | `buttonVariants` on the terminal CTA | The shared button scales to 1.02 on hover and 0.97 on press. That snap sits on the receipt action. | Use a still button on this stage. Keep the press scale for catalog controls. |
| F15 | P3 | 1 | `page.tsx` | The page is a client component and exports no title. The tab keeps the root default, "SnapCos - Premium Costume Rentals", through confirming, paid, pending, and failed. | Set the document title from the view: "Payment confirmed", "Payment not confirmed", "Payment didn't go through". |

## Questions skipped: delegated summary run
