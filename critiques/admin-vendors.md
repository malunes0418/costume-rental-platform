⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/admin/vendors`
- **Page:** `apps/web/src/app/admin/vendors/page.tsx`
- **Shell:** `apps/web/src/app/admin/layout.tsx`. Public navbar is omitted: `ConditionalNavbar` returns null for any `/admin` path. The messenger dock also returns null when `user.role === "ADMIN"`.
- **Job:** the vendor approval queue. An ops admin decides whether a house waiting on identity review is approved or rejected. Pending, approved, and rejected need to read as different states.
- **Evidence:** source only. Page, admin layout, the admin client types those files call, `isInlineIdDocument`, `apiFetch`, the admin vendor list/approve/reject handlers, and the shared admin header / queue banner / drawer those patterns name in `.impeccable.md`. No dev server, no browser, no `impeccable detect`. Nothing below is a live observation. Image load, contrast ratios, and whether the Sonner toast is announced were not checked.

## Design Health Score

**17/40 — Poor.** Major UX overhaul of this queue before an admin can trust it. The list is readable enough to finish a happy-path click, which keeps it out of Critical. The score is low because a house can be approved or rejected in one unguarded click, a failed load renders the success empty state, and pending / approved / rejected do not look like three states.

All 10 heuristics are scored. Applicable maximum is 40.

| # | Heuristic | Score | Key issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | Skeletons, a selected tab, disabled buttons, and toasts exist. The page never shows a pending count, pending rows have no status, and a failed load falls through to the success empty copy. F1, F4, F7 → 3 |
| 2 | Match System / Real World | 2 | Approve, Reject, and Pending are plain words. The surface says "Vendors" and "stores", prints raw enums, and drops the house / identity-review language the overview uses to send people here. F6 → 3 |
| 3 | User Control and Freedom | 2 | Sidebar, logout, and tab switches are exits. Approve and reject commit immediately, this page has no undo, and the All tab has no actions at all. F2 → 3 |
| 4 | Consistency and Standards | 2 | The curtain sidebar and display title match the ops shell. The body skips the shared queue banner, detail drawer, and coral primary, and the All tab renames the same timestamp. F5, F6, F15 → 3 |
| 5 | Error Prevention | 1 | Both decisions are one click. A missing ID is silent. The client sends no `review_note`, and the service then stores null. F2, F3 → 2 |
| 6 | Recognition Rather Than Recall | 3 | Pending rows show the house name, the person, the email, the date, the bio, and the ID on the same row, with text on the buttons. The All tab strips that evidence, and the selected tab is only a color change. F3, F5, F13 → 4 |
| 7 | Flexibility and Efficiency of Use | 1 | Two tabs and per-row clicks. No search, status filter, sort, bulk path, or shortcut. F8 → 2 |
| 8 | Aesthetic and Minimalist Design | 2 | The list is spare, and the title is the loudest thing on the screen. Status is 9px, the two decisions have equal weight, and a long bio is uncapped. F1, F11 → 3 |
| 9 | Error Recovery | 1 | Load failures toast a fixed sentence and then render "All clear." or "No vendors yet." There is no retry. Action errors keep the row, which is the one sound recovery path. F4 → 2 |
| 10 | Help and Documentation | 1 | One subtitle. Nothing says what approve or reject lets the house do next, or that the ID is the thing to check. F9 → 2 |
| **Total** | | **17/40** | **Poor** |

**Cognitive load: high (6 of 8 checklist items fail).**

| Check | Result | Why |
|---|---|---|
| Single focus | Fail | The subtitle splits the job into applications and active stores. Pending and All are equal tabs. Approve and Reject are equal buttons. |
| Chunking | Fail | A pending row can hold a house name, a person, an email, a date, a full bio, an ID, and two actions at once. |
| Grouping | Pass | Identity and evidence sit on the left. Actions sit on the right. The tabs are a separate control. |
| Visual hierarchy | Fail | The 4xl/5xl "Vendors" title outranks the queue. Pending rows have no status weight. On All, status is `text-[9px]`. |
| One thing at a time | Fail | Reading the ID and choosing approve or reject are the same row. Reject does not ask for a reason first. |
| Minimal choices | Pass | The decision itself is two buttons. The mode switch is two tabs. |
| Working memory | Fail | The All tab drops the bio and the ID. `reviewed_at` is on the payload and never shown. The success toast does not name the house. |
| Progressive disclosure | Fail | Pending shows everything inline. All hides the evidence. A missing ID is absence, not a disclosed state. |

The action choice is two options, inside the working-memory limit. The shell is not: `NAV` in the admin layout is 10 top-level links, past the 5-item navigation limit. A pending row also asks the admin to hold more than four facts before clicking.

**Emotional journey.** Arrival is a generic directory, not the amber "waiting for identity review" handoff from Housekeeping. The peak — opening or refusing a house — is two matching outline buttons. The end of a click is the toast "Vendor approved." or "Vendor rejected." and the row disappears. The only composed ending is "All clear.", and that ending is also what a failed fetch renders.

## Design specificity

**Verdict: category-interchangeable queue inside an on-brand shell.**

The ops frame is specific. The sidebar is curtain black (`oklch(0.17 0.02 30)`), the active item is the coral primary, the eyebrow says "Ops console", and the public navbar is gone. That frame could not be lifted onto a colorless SaaS admin without looking wrong.

The page body could. "Admin / Vendors / Manage vendor applications and oversee active stores", a gray Pending | All Vendors switch, a hairline divided list, and equal emerald and red outline buttons are a stock marketplace vendor table. `.impeccable.md` asks for the opposite: vendor state visible, identity review that reads clearly, coral for the primary action, and an amber action-required queue. Housekeeping already speaks that way — "`N` vendor application(s) waiting for identity review" and the CTA "Open vendor queue" link to this route. This page does not continue the sentence.

Two implementation facts make the body more generic than the design context claims:

- The page does not use `AdminPageHeader`, `AdminQueueBanner`, `AdminKpiStrip`, or `AdminDetailDrawer`. It inlines a header and a divided list.
- Root layout sets `--font-display` to Fraunces and `--font-sans` to Plus Jakarta Sans. This page's titles use `font-display`. The design context specifies Host Grotesk and Source Sans 3. Fraunces plus Jakarta is a default editorial pairing, and it fights "avoid colorless editorial minimalism."

**Deterministic scan:** skipped. Detect CLI was not run. This is not a clean scan.

**Visual overlays:** none. No browser, no injection, no screenshot. Do not treat this file as confirmation of contrast, wrap, or image-load behavior.

## Overall impression

An admin can see who applied and can click Approve or Reject without leaving the row. That is the right skeleton for a queue. It does not yet feel like a decision about a house. Pending rows are unmarked, approved and rejected collapse into a 9px enum on a second tab, and the dangerous click is as easy as the safe one. The single biggest opportunity is to make the three states unmistakable and to put identity, a note, and a coral approve action in one review step.

## What's working

1. **The finished-queue ending is written.** When `pendingVendors` is empty after a successful render path, the page shows a check icon, "All clear.", and "No pending applications." The All empty state tells the admin to approve applications first. That is the right end of this job. F4 is about the same branch also catching failures.
2. **The pending row keeps the applicant in view.** House name (`store_name` or `business_name`, then `Vendor Application #id`), the person's name, email, "Applied {date}", optional bio, and the ID preview sit on the row with the buttons. The image alt is "Submitted government ID". Approve and Reject are words plus icons, not icon-only controls.
3. **A failed click does not eat the row.** `handle` removes the pending row only after the request resolves, both buttons disable while `actioning === user_id`, and the catch toasts `e?.message` or "Action failed." The shell also stays out of the way: curtain sidebar, coral active Vendors item, no public navbar, no messenger dock for an admin.

## Priority issues

### F4 · P1

**What:** A failed vendor fetch renders the success empty state.

**Why:** `pendingVendors` and `allVendors` start as `[]`. The load `catch` only toasts and discards the error. `finally` sets `loading` to false. The render then treats length 0 as "All clear. / No pending applications." or "No vendors yet. / Approve some applications first." An admin can believe the queue is finished and walk away. The All toast makes it worse: it says "Failed to load active vendors" for a list that includes every status. The load catch never surfaces `ApiError.message`.

**Fix:** Split error from empty. On rejection, render a retry with the error message, and reserve "All clear" for a request that resolved with an empty list. Toast "Failed to load vendors" for the All tab.

### F2 · P1

**What:** Approve and Reject commit in one click, and this screen clears the review note.

**Why:** The two buttons share height (`h-9`), tracking, and placement (`gap-2`). Neither confirms. The page calls `adminApproveVendor(userId)` and `adminRejectVendor(userId)` with no second argument. Those functions JSON-encode `{ review_note }`, and `JSON.stringify` drops an undefined value, so the body is `{}`. `updateVendorStatus` then sets `profile.review_note = reviewNote || null` and stamps `reviewed_at`. A refusal of a house leaves a blank reason. The All tab has no reverse action. The source comment says an action menu can be added later.

**Fix:** Make Approve the coral primary and Reject a quieter destructive button. Confirm reject. Collect a note, required on reject, and send it as `review_note`. Change the service so an omitted note does not wipe a note already stored. Until a reverse action exists, the confirm step is the only emergency exit.

### F1 · P1

**What:** Pending, approved, and rejected do not look like different states.

**Why:** On Pending, status is only the tab. Rows are one divided list with hover tint and no label. On All, status is a `text-[9px]` uppercase chip: `APPROVED` emerald, `PENDING` amber, and every other string — including `REJECTED` and the `"NONE"` fallback in `listAllVendors` — uses the destructive border. Color plus a raw enum is the whole difference. The amber "Action required" queue banner used on Housekeeping is not on this page. The design principle is that application and moderated states should feel distinct.

**Fix:** Give the pending list an amber waiting header and a visible "Pending" label on each row, with the word present, not color alone. On All, name three states in readable type: Pending (still actionable), Approved, Rejected. Style `NONE` as unknown, separate from rejected. Use a full border, a background tint, or a leading label. Do not add a thick left stripe.

### F3 · P1

**What:** Missing identity evidence is invisible, and Approve stays the same button.

**Why:** `{v.id_document_url ? <IdDocumentPreview /> : null}` renders nothing when there is no document. The admin gets no "No ID submitted" line and no extra step before approval. When a URL exists, both list mappers set `id_document_url` to `/api/admin/vendors/:id/id-document`. `isInlineIdDocument` treats that path as an image, so the page mounts an `img` at `h-24 w-36` (96×144) even when the file is not an image. The text link "Open ID document" renders only if that helper returns false or the img `onError` runs. Whether those images load was not checked.

**Fix:** Always show an identity line: "ID submitted" or "No ID submitted". Do not leave Approve as an unguarded primary when no document is listed. Put a readable preview, or the text link, in `AdminDetailDrawer` instead of relying on a 96×144 thumb. Keep the text link available for any file the img cannot show.

### F5 · P2

**What:** The All tab flattens the three states and drops the decision record.

**Why:** All rows omit bio, ID, and actions. A `PENDING` house in that list cannot be approved here. The date label is "Joined" and the value is `created_at`. `reviewed_at` is mapped by both list endpoints and never rendered. `review_note` is shown only if one is already present, which this page's approve/reject calls do not write (see F2). Pending, approved, and rejected become the same row with a tiny chip.

**Fix:** On every house, show the status word, the bio, the ID line, and "Reviewed {reviewed_at}" when that timestamp exists. If status is `PENDING`, show the same approve and reject actions as the queue.

## Persona red flags for an admin approving a house

Primary action, from source: land on `/admin/vendors` (default tab `PENDING`), read a row, click Approve or Reject, see a toast, and lose that row from local pending state. The All tab is the history view.

### House approver (ops admin)

Archetype from `.impeccable.md`: the ops console exists to review identity and gate approval without sounding punitive. Not a real person.

- **The handoff breaks.** Housekeeping promises "waiting for identity review" and "Open vendor queue". This page titles itself "Vendors" and "oversee active stores." The approver has to translate.
- **Pending does not look waiting.** There is no count, no amber band, and no per-row status. Approved and rejected appear only after switching to All, as 9px enums, and rejected shares its chip with `NONE`.
- **The identity check is optional by omission.** No document means no line at all. Approve is still one click. A 96×144 thumb is the largest preview this page offers.
- **The refusal has no voice.** There is no reason field. The service stores null when the note is omitted, so the audit of why a house was refused is blank. The success toast says "Vendor rejected." and does not name the house.
- **The record lies about time.** After the decision, All says "Joined" and uses `created_at`. The review time the service writes is unused.

### Alex (impatient power user)

- **One house at a time, with no jump.** No search on name or email, no status filter, no sort, no bulk select, no shortcut. `data-email` is on pending rows only, and nothing in the UI searches it. Clearing a stack means a click per row.
- **The sidebar count vanishes on arrival.** `NavBadge` renders only when the item is not active. The pending total Alex used to pick Vendors is gone on this route, and the tabs do not replace it.
- **A mis-click cannot be undone here.** Alex hates needless confirms on low-risk edits. Rejecting a house is not that. There is no confirm, and the All tab's action slot is a comment about a future menu. The row is already gone from the pending list after success.

### Sam (keyboard and assistive tech)

- **The selected queue is visual.** The two tabs are buttons with no `role="tab"`, no `aria-selected`, and no tablist. Selection is `bg-background` versus muted text. The list region has no `aria-busy` while the skeletons show.
- **Auth is a blank.** The admin layout returns `null` until auth finishes and the user is an admin. There is no text status for that wait.
- **A missing ID is silent.** The image that does render has a real alt string. The row with no URL has no alternative text for "nothing submitted", so the gap is invisible to a screen reader too.
- **Status type is 9px uppercase.** The chip includes the enum, so it is not color alone, but at `text-[9px]` and `tracking-widest` the word is a poor scan target under zoom. Contrast was not measured.
- **The row's removal is not marked on the list.** Success copy is only the `toast.success` call. This page does not set a live region on the queue. Sonner announcement was not verified.
- **The buttons are real buttons.** They are in tab order and this file does not set `outline-none`. That is not an icon-only trap. They are `h-9` (36px) with `gap-2` between Approve and Reject, which is tight for a motor impairment.

## All findings

15 findings. None omitted.

| ID | P | H | Where | What | Fix |
|---|---|---|---|---|---|
| F1 | P1 | 1, 8 | `apps/web/src/app/admin/vendors/page.tsx` pending rows and All status chip | Pending rows have no status label or tint. All prints raw `v.status` at `text-[9px]`: emerald for `APPROVED`, amber for `PENDING`, destructive for everything else, including `REJECTED` and `NONE`. | Amber waiting header plus a text "Pending" label on queue rows. Named Approved, Rejected, and Unknown treatments at readable size. Tint, full border, or a leading word. No thick side stripe. |
| F2 | P1 | 3, 5 | `handle` in the vendors page; `adminApproveVendor` / `adminRejectVendor`; `AdminService.updateVendorStatus` | Equal one-click buttons. Client omits `review_note`. Service sets `profile.review_note = reviewNote \|\| null` while stamping `reviewed_at`. No undo on this page. | Coral Approve, quieter Reject, confirm reject, send a note, stop nulling an existing note, and add a reverse or inspect action. |
| F3 | P1 | 5, 6 | `IdDocumentPreview`; `id_document_url` conditional; `isInlineIdDocument`; admin list mappers | No URL renders nothing, and Approve is unchanged. The list URL `/api/admin/vendors/:id/id-document` is classified as an inline image, so an `img` at `h-24 w-36` mounts for every document from this API. The text link is the fallback. Image success or failure was not observed. | Always show "ID submitted" or "No ID submitted". Guard Approve when no ID is listed. Offer the text link up front and review the file in the detail drawer at a readable size. |
| F4 | P1 | 9 | Vendors page load `catch` / empty branches | Initial state is `[]`. A rejected fetch toasts a fixed string, ignores `ApiError.message`, and the empty branch renders "All clear." or "No vendors yet." The All toast says "active vendors". | Error state with retry. Success empty copy only after a resolved empty list. Match the All toast to the All list. |
| F5 | P2 | 4, 6 | All tab rows | Bio, ID, and actions are omitted. Pending rows in All cannot be actioned. "Joined" prints `created_at`. `reviewed_at` is unused. `review_note` shows only if some other writer set it. | Show status, evidence, review time, and pending actions on every house. |
| F6 | P2 | 2, 4 | Vendors page header and tabs, compared with `apps/web/src/app/admin/page.tsx` and `.impeccable.md` | Eyebrow "Admin", title "Vendors", subtitle about stores. Tabs are gray raised pills. Approve is an emerald outline. The overview CTA that links here says "Open vendor queue" and "identity review". The page does not use the shared header, queue banner, or drawer. | Title it as the vendor queue, keep the identity-review wording, and use the coral primary for the forward action. |
| F7 | P2 | 1 | Vendors tabs; `NavBadge` in `apps/web/src/app/admin/layout.tsx` | Tabs have no counts. The sidebar badge is hidden when Vendors is active (`!isActive`). The pending total disappears on the queue itself. | Show the pending count on the Pending tab and keep the sidebar count on the active item. |
| F8 | P2 | 7 | Vendors page list; admin `NAV` | No search, status filter, sort, bulk, or shortcut. The shell lists 10 destinations with no grouping. | Search name and email. Filter All by Pending, Approved, and Rejected. Group the sidebar. Do not add blind bulk approve for identity review. |
| F9 | P2 | 10 | Vendors page copy | The page never says what the click does. In `VendorService.buildCapabilities`, `APPROVED` can draft, and can publish and accept reservations only with a payment method; `PENDING` can draft only; `REJECTED` cannot draft, publish, or accept. | One line at the decision describing those outcomes, including the payment-details block on publish. |
| F10 | P2 | 1 | `handle` toasts and `actioning` | Toasts are "Vendor approved." and "Vendor rejected." with no house name. One `actioning` id disables both buttons and does not say which action is in flight. | Name the house in the toast. Mark the clicked button busy. |
| F11 | P3 | 8 | Bio paragraph on pending rows | Bio is `max-w-2xl text-sm leading-6` with no clamp, so one long bio takes the row. | Clamp the row. Put the full bio in the review drawer. |
| F12 | P3 | 5 | Approve and Reject buttons | `h-9` (36px) and `gap-2` between a forward action and a destructive one. | At least 44px tall, with a wider gap before Reject. |
| F13 | P2 | 6 | Tab buttons; vendors loading block; admin layout auth gate | Tabs lack `role="tab"`, `aria-selected`, and a tablist. The list has no `aria-busy`. The layout renders `null` with no status text while auth is unresolved or the user is not an admin. | Expose the selected tab. Mark the list busy while loading. Replace the blank auth gate with a short status line. |
| F14 | P3 | 6, 8 | All status chip; "Open ID document" link | Status is `text-[9px]`. The fallback ID link is `text-[10px]` uppercase with wide tracking. | At least `text-xs`, sentence case, for status and the document link. |
| F15 | P2 | 4 | `apps/web/src/app/layout.tsx` font variables, inherited by this page's `font-display` titles | Display is Fraunces and UI sans is Plus Jakarta Sans. The design context specifies Host Grotesk and Source Sans 3. | Load the documented pairing. This queue cannot look like the ops console while it inherits the editorial default. |

Questions skipped: delegated summary run.
