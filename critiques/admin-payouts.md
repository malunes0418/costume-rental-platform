⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/admin/payouts`
- Page: `apps/web/src/app/admin/payouts/page.tsx`
- Layout: `apps/web/src/app/admin/layout.tsx` (public navbar is not mounted; ops sidebar only)
- One level out: `AdminPageHeader`, `AdminKpiStrip`, `AdminDataTable`, `AdminDetailDrawer`, payout client types in `apps/web/src/lib/admin.ts`, and the payout service those calls hit (`PayoutService`)
- Method: source reading only. Detector CLI and live browser were not run. Nothing below is a claim about a rendered pixel, a measured contrast ratio, or a network response observed in a browser.

## Design Health Score

**17/40 — Poor.** The 12–19 band is a major overhaul: the ops shell is real, and the money commit path is not safe to release against.

Cognitive load: **high** (6 of 8 checks failed).

| Check | Result |
|---|---|
| Single focus | Fail. Sync, four headline figures, two modes, and the settlement decision compete. The pending queue is the second tab. |
| Chunking | Fail. The ops nav is 10 links in one list. The vendor drawer asks for an unbounded entry scan plus one lump-sum commit. |
| Grouping | Fail. Available, held, in-payout, and paid are one ledger. The table and the drawer show a subset, and the in-payout figure is only in the page strip. |
| Visual hierarchy | Fail. The title and KPI values are `text-4xl` / `text-5xl`. Create, Mark paid, Mark failed, and Hold are 9–10px uppercase. |
| One thing at a time | Fail. One `notes` string feeds hold, release, create, mark paid, and mark failed. |
| Minimal choices | Pass. The page toggle is two options. A pending payout offers two commit buttons. |
| Working memory | Fail. An entry is `Res #` plus a net. The destination account, prior payouts, and who last acted are off the decision surface. |
| Progressive disclosure | Pass. A row opens `AdminDetailDrawer` instead of inlining every action. |

Decision point over four visible options: the sidebar `NAV` array has 10 destinations.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 2 | F4, F14, F17, F18. F4 and F17 earn the next point: totals that say their scope, and a loading/error strip that does not read as ₱0.00. |
| 2 | Match between system and real world | 2 | F9, F10, F11. Human status names, business-name search, and reservation dates earn a 3. |
| 3 | User control and freedom | 2 | F1, F13. A confirm step with a cancel earns a 3. Mark paid still has no undo. |
| 4 | Consistency and standards | 2 | F5, F6, F7. The same four balances everywhere, and a payout status filter like the other admin queues, earn a 3. |
| 5 | Error prevention | 1 | F1, F2, F5. Confirm, a bound entry set, a chosen payment method, and a required failure reason earn a 2. |
| 6 | Recognition rather than recall | 2 | F2, F3, F11. Destination, receipt, and reservation facts on the drawer earn a 3. |
| 7 | Flexibility and efficiency | 1 | F7, F12. A status filter and a keyboard path into the drawer earn a 2. |
| 8 | Aesthetic and minimalist design | 2 | F10, F15, and the JSON dump in F2. Readable commit labels and labeled account fields earn a 3. |
| 9 | Error recovery | 2 | F17, F5. An inline retry that leaves the last figures in place earns a 3. |
| 10 | Help and documentation | 1 | F10, F19. One-line definitions of Available, Held, and In payout, plus what Sync writes, earn a 2. |
| **Total** | | **17/40** | **Poor** |

## Design specificity

**Category-interchangeable ledger wearing this product's chrome.**

The shell is authored for this ops console: curtain-black sidebar (`oklch(0.17 0.02 30)`), eyebrow "Ops console", coral `bg-primary` on the active nav item and on the commit buttons, `font-display` titles, `rounded-xl` surfaces, peso formatting, and the Admin page kit (`AdminPageHeader`, `AdminKpiStrip`, `AdminDataTable`, `AdminDetailDrawer`). That matches `.impeccable.md` for admin chrome, including coral for primary actions.

The settlement surface itself could move to another marketplace without a rewrite. Eyebrow "Finance", title "Payouts", description "Vendor balances, earning entries, and manual settlements." Four equal KPI cards. A Balances / Payouts toggle. A dense table. A drawer that ends in a `<pre>` of `JSON.stringify` on the payment snapshot. The admin patterns already written for this product — queues first, search plus status chips, audit on the mutation — are the ones this page drops. The pending payout queue is a tab, and the active nav item hides its amber count.

Deterministic scan: not run (delegated skip). Visual overlay: none. No detector counts, and no false-positive list.

## Overall impression

This is a capable ops frame around a payout desk that will not show its work. An admin can find a vendor, see an available figure, and press a coral button. The press is the whole ceremony. Source shows the create call can sync earnings and then take every available entry, while the button still displays the pre-click balance, and the payment method is chosen for them. Mark paid closes the drawer. The record of who did it, when, to which account, and for which reservations is on the payload and in `adminAuditService`, and it is not on this screen.

The emotional end of the task is a toast ("Marked paid" or "Marked failed — entries released") and an empty drawer slot. The peak should be a receipt that stays put: amount, account, entries, actor, time. The valley is the raw snapshot and a headline strip that sums whatever page of vendors is loaded.

## What's working

1. **The route stays in the ops console.** `AdminLayout` does not mount the public navbar. Desktop gets the curtain-black rail; `/admin/payouts` is a labeled item with a `pendingPayouts` badge key. Mobile gets a menu button (`aria-label="Open menu"`) instead of the storefront bar.
2. **Commit hierarchy matches the admin rules.** Create payout and Mark paid use `bg-primary`. Mark failed is a destructive outline and is rendered only when `selectedPayout.status === "PENDING"`. Create is disabled when `available_balance <= 0`. One `actioning` flag disables the other money buttons while a request is in flight. The drawer closes on Escape and on the overlay.
3. **Amounts are real pesos, and empty copy exists.** Cells use `formatPeso` and `tabular-nums`. The create button repeats the available amount. The table has empty titles, and an empty entry list says to sync completed reservations.

## Priority issues

### F1 · P1 — Money actions commit on the first click

- **What:** Sync earnings, Hold, Release, Create payout, Mark paid, and Mark failed call their APIs directly. There is no confirm step anywhere under `apps/web/src/app/admin`. Notes are optional on every one of those calls.
- **Why:** Mark paid sets the payout to PAID and the included entries to PAID (`PayoutService.markPayoutPaid`). Mark failed returns those entries to AVAILABLE. Create includes every available entry (see F2). Sync inserts earning rows. A misclick is a ledger write. Create is the only control disabled at a zero available balance. The others wait only on the shared `actioning` flag.
- **Fix:** A confirm step on each write, naming the vendor, the amount, the entry count, and the account. Require a reason on Mark failed and on Hold. Keep the primary button coral. Cancel returns to the same drawer with the notes intact.

### F2 · P1 — The amount on the button is not the amount the service will pay

- **What:** `createPayout()` sends `{ vendor_id, notes }` only. It does not send `entry_ids` or `payment_method_id`, even though `adminCreatePayout` accepts both. `getVendorPayoutDetail` returns `payment_methods` and the page never reads them. After the fact, the payout drawer prints `JSON.stringify(payment_method_snapshot ?? null)` in a `<pre>`. A null snapshot renders as the characters `null`.
- **Why:** In `PayoutService.createPayout`, the handler calls `syncEligibleEntries` first. With `entry_ids` omitted, it then loads every `AVAILABLE` entry and sums those. With `payment_method_id` omitted, it takes the first active method ordered by `sort_order`, then `id`, and snapshots account name, account number, bank, and QR URL. The button label is `detail.balances.available_balance` from before that sync. The admin is confirming a figure and a destination the click does not lock.
- **Fix:** Show the active methods as labeled fields (type, label, account name, account number, bank) and require one, passed as `payment_method_id`. Pass the entry ids the drawer is committing. If create still syncs first, refresh the amount and the entry list and require a second confirm when the total changed. Replace the `<pre>` with those same fields on the payout drawer.

### F3 · P1 — The audit trail is written and then left off the screen

- **What:** `AdminPayout` includes `notes`, `created_by`, `paid_at`, `created_at`, and `entries`. `listPayouts` includes vendor and entries. `getVendorPayoutDetail` includes a `payouts` array. The service records `payout.create`, `payout.mark_paid`, `payout.mark_failed`, `payout.entry_hold`, and `payout.entry_release` through `adminAuditService`. The payout drawer renders status, the JSON snapshot, and `failure_reason` when present. The table columns are id, vendor, amount, and status. The page never calls `adminListAuditLogs`.
- **Why:** An admin releasing funds needs to see who created the payout, when it was marked paid, the note, and which reservations moved. `created_by` on the payload is a numeric id, so the screen can show that id today and should join a name. A separate Audit nav item does not put the trail on the decision.
- **Fix:** On the payout drawer, show created time, paid time, actor, notes, and the included entries (reservation, net, status). On the vendor drawer, list `detail.payouts`. Link each row to the audit events for that payout id. Leave this block visible after Mark paid (see F5).

### F4 · P1 — The KPI strip sums the current page and reads as the house total

- **What:** `kpiItems` reduces the `balances` array, which is `res.data` for the current page (`pageSize` 20). Labels are Available "ready to pay", Held "on hold", In payout "pending settlement", and Paid "cleared". The strip renders only when `view === "balances"`. `listVendorBalances` orders vendors by `id ASC`; the page then sorts that page by `available_balance` descending (`orderedBalances`).
- **Why:** Page one is the first 20 approved vendors by id, rearranged by available balance. The four large figures are that slice. Nothing in the label says "this page". An admin can read a small "ready to pay" number while later pages hold the rest. Sorting inside the page also hides the fact that the highest balance in the house may not be on this page.
- **Fix:** Load platform sums from a total the list response does not currently include, and label them as house totals. Keep the page rows in the server order, or sort the full set on the server. On the Payouts tab, show pending count and pending amount instead of hiding the strip.

### F5 · P1 — One notes field, an optional failure reason, and the receipt disappears

- **What:** `notes` is a single state. `openVendor` clears it. `setSelectedPayout` does not. Hold, release, create, mark paid, and mark failed all send that string. The input placeholder is "Notes / reason" in the vendor footer and "Notes / failure reason" in the payout footer, with no `<label>`. Mark paid and mark failed then set `selectedPayout` to null. Success copy is a toast.
- **Why:** A hold reason typed for one vendor stays in state and can be posted as the paid note or the failure reason on the next payout. `markPayoutPaid` writes `payout.notes` when the string is non-empty. `markPayoutFailed` stores whatever was passed as `failure_reason`, including empty. The drawer close removes the only place status, amount, and snapshot were together.
- **Fix:** Separate fields: hold reason on the entry, payout note on create, required failure reason on mark failed. Clear them when the target record changes. After a successful mark, keep the drawer open on the returned status, actor, and time, with the write buttons gone.

## Persona red flags

Primary action walked through source: open Balances, open a vendor, hold anything that should not go out, create a payout, switch to Payouts, mark it paid.

### Ops admin releasing vendor payouts: "Rae"

Rae's job on this route is to pay a house the right net, to the right account, and to leave a trail.

- **Red flag:** Create payout is one coral control whose peso label is the pre-sync available balance, while `createPayout` omits `entry_ids` and `payment_method_id` (F1, F2). Rae cannot see the account list the detail request already returned.
- **Red flag:** After Mark paid, the drawer unmounts. `created_by`, `paid_at`, `notes`, and `entries` are on the type and not in the drawer (F3, F5). The trail exists in the audit service and is invisible here.
- **Red flag:** The four headline numbers are the current page of vendor ids, labeled "ready to pay" and "cleared" (F4). Rae can close the queue early.
- **Red flag:** Hold and Create share the footer notes box (F5). A reason meant to freeze one reservation can ride along on the payout.

### Impatient power user: "Alex"

- **Red flag:** The payout list request is `{ page, pageSize }` only. `adminListPayouts` accepts `status` and `vendorId`. The search box is rendered only for Balances (F7). Alex cannot filter to PENDING without scanning chips.
- **Red flag:** There is no bulk pay, no entry multi-select (the table's `selectable` prop is unused), and no shortcut. Each vendor is a row click, then a full-balance create.
- **Red flag:** Rows are `onClick` on `<tr>` with no `tabIndex` and no key handler (F12). The pending badge on the Payouts nav item is omitted while that item is active (`!isActive`), so the queue count disappears on arrival (F14).

### Accessibility-dependent user: "Sam"

- **Red flag:** The path that opens a vendor or a payout is click-only on the row (F12). Keyboard use stops at the toggle, the search field, sync, and the pager.
- **Red flag:** `AdminDetailDrawer` sets `role="dialog"` and `aria-modal="true"` and does not move focus, trap it, or set `aria-labelledby`. The page behind stays in tab order. `detail` and `selectedPayout` are independent, so both dialogs can be open; both register an Escape listener (F13).
- **Red flag:** Pager buttons are `ChevronLeftIcon` / `ChevronRightIcon` with no accessible name. Notes and search expose a placeholder and no label (F16, F20). Status text is present, so color is not the only signal; the chip is still `text-[9px]` uppercase, and PAID shares its emerald treatment with AVAILABLE, while HELD shares its destructive treatment with FAILED (F10, F15).

## All findings

23 findings. P0: 0. P1: 6. P2: 14. P3: 3.

| ID | P | H | Where | What | Fix |
|---|---|---|---|---|---|
| F1 | P1 | 5 | `page.tsx` sync, hold, create, mark paid, mark failed | Each money write fires on click. Notes are optional. No confirm in the admin app routes. | Confirm vendor, amount, entry count, and account. Require a reason to fail or hold. |
| F2 | P1 | 5 | `createPayout` in `page.tsx`; `PayoutService.createPayout`; payout drawer `<pre>` | The client omits `entry_ids` and `payment_method_id`. The service syncs, then pays every AVAILABLE entry to the first active method. The button shows the old available balance. `payment_methods` is unused. The snapshot is `JSON.stringify`, or the text `null`. | Choose a method and the entries, pass those ids, reconfirm if sync changes the total, and render snapshot fields. |
| F3 | P1 | 6 | Payout table, payout drawer, vendor drawer | `created_by`, `created_at`, `paid_at`, `notes`, `entries`, and `detail.payouts` are unused. Audit writes are not loaded on this page. | Show a receipt and the vendor's payout history. Link audit rows for that payout. `created_by` is a numeric id until a name is joined. |
| F4 | P1 | 1 | `kpiItems`; `orderedBalances`; `listVendorBalances` | The strip sums the current page of 20 and uses house-wide captions. Server order is vendor id. The client re-sorts that page by available balance. The strip is absent on the Payouts tab. | House totals with an explicit scope. Server-side sort. Pending amount on the Payouts tab. |
| F5 | P1 | 5 | Shared `notes`; both drawer footers | One string feeds five writes. Opening a payout does not clear it. Failure reason can be empty. Success closes the payout drawer. | Per-action fields, required failure reason, clear on target change, leave the updated payout open. |
| F6 | P2 | 4 | Balance columns; vendor drawer balances | The row shows available, held, and paid. `pending_payout_balance` and `gross_total` are on `AdminVendorBalance` and omitted. The drawer shows available and held, not pending or paid, and ignores `payouts`. | Show all four balances on the row and in the drawer, plus the payout history. |
| F7 | P2 | 7 | Payouts toggle branch | `adminListPayouts` is called with page and page size. The search field is inside `view === "balances"`. Status and vendor filters exist on the client function and are unused. | Status chips and search on the payout list, passed through as `status` and `vendorId` or `q`. |
| F8 | P2 | 6 | `orderedBalances` | The displayed order is a sort of the current id-ordered page, so "highest available" means highest on this page. | Sort in the query, and say which order the table is in. |
| F9 | P2 | 2 | Balances search; `listVendorBalances` | The row title prefers `business_name`. The query matches `User.name` and `User.email` only. | Search `business_name` as well as name and email. |
| F10 | P2 | 2 | `StatusChip` | The label is the raw enum (`INCLUDED_IN_PAYOUT`, and the rest). PAID and AVAILABLE share emerald. PENDING and INCLUDED_IN_PAYOUT share amber. HELD and FAILED share destructive. CANCELLED and VOID fall through to the muted class. | Plain labels (Paid, Available, In payout, On hold, Failed, Cancelled, Void), each with its own treatment. Keep the word, not color alone. |
| F11 | P2 | 6 | Entry list in the vendor drawer | The row prints `Res #{reservation_id}` and `net_amount`. The detail query includes reservation `status`, `total_price`, `start_date`, and `end_date`. The entry model also has `gross_amount`, `fee_amount`, and `fee_rate`. | Show dates, reservation status, gross, fee, and net on the entry being held or paid. |
| F12 | P1 | 7 | `AdminDataTable` row `onClick` | Vendor and payout drawers open from a click on `<tr>`. The row is not focusable and has no key handler. | A real control per row ("Open"), reachable by keyboard, with a visible name. |
| F13 | P2 | 3 | `AdminDetailDrawer`; `detail` and `selectedPayout` | The dialog does not move or trap focus and has no `aria-labelledby`. Both drawers can be open. Both listen for Escape. Switching tabs does not clear `detail`. | One drawer at a time, focus moved in and restored on close, label wired to the title. Close the vendor drawer when leaving Balances. |
| F14 | P2 | 1 | `AdminSidebar` `NavBadge` | The badge renders only when the item is inactive. On `/admin/payouts` the pending count is removed from the nav, and the page header has no pending count of its own. | Keep the count on the active item, and repeat "N pending" on the Payouts view. |
| F15 | P2 | 8 | Commit buttons and `StatusChip` | Create, Mark paid, Mark failed, Hold, and the chips are `text-[9px]` or `text-[10px]` with `uppercase` and `tracking-widest`, under a 4xl title and 4xl KPI values. | Body-size labels on the money buttons. Keep uppercase for short eyebrows only. |
| F16 | P2 | 6 | Search `Input`; both notes `Input`s | Placeholder copy is the only name ("Search vendors…", "Notes / reason"). The search icon has no accessible name. | A visible label for search and for each reason field. `aria-hidden` on the decorative icon. |
| F17 | P2 | 1 | `kpiItems` initial state and the `catch` in `load` | `balances` starts as `[]`, so the strip is ₱0.00 while the table is in its skeleton (`loading`). A load error toasts "Failed to load payouts." and clears the arrays, so the strip becomes ₱0.00 again. There is no retry control. | A loading and an error state on the strip. Keep the last good figures. Offer retry. |
| F18 | P2 | 1 | `GET /api/admin/payouts/balances`; Sync button | `listVendorBalances` calls `syncEligibleEntries()` before the query, so the request that fills the table is also a write. The Sync button is a second path and is the one that toasts `created`. That handler drops `fee_rate`. Create payout syncs again inside the service. | Say on the page that loading balances syncs. Show the created count and fee rate from Sync. Do not sync again inside create without showing the new total. |
| F19 | P2 | 10 | Empty titles; header description | "No vendor balances" / "Approved vendors with earnings will appear here." and "No payouts yet" do not define Available vs Held vs In payout, and they do not point at Sync. The header description is one generic sentence. The entry empty state does mention sync. | One line under the strip defining the four buckets, and empty states whose action is Sync or Create. |
| F20 | P3 | 7 | Both table footers | Previous and next are icon buttons with `p-1.5` and `size-3.5` icons, no accessible name. The class sizes them well under a 44px target. | Named buttons, at least 44px, "Previous page" and "Next page". |
| F21 | P3 | 8 | `AdminDataTable` footer wrapper and the page footer | The table wraps `footer` in `px-4 py-3`, and the page footer adds another `px-4 py-3`. | One padding owner. |
| F22 | P3 | 8 | `NAV` in `admin/layout.tsx` | Ten destinations sit in one group (Overview through Settings). Working memory for a choice point is about four. | Group the rail (catalog, trust, money, access) so Payouts sits with the money cluster. |

Questions skipped: delegated summary run
