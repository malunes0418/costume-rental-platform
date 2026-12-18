⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/admin/reservations`
- **Page:** `apps/web/src/app/admin/reservations/page.tsx` (`AdminReservationsPage`)
- **Layout:** `apps/web/src/app/admin/layout.tsx`. Storefront navbar is not rendered: `ConditionalNavbar` returns null when `pathname.startsWith("/admin")`. This layout mounts its own curtain-black sidebar (`oklch(0.17 0.02 30)`, eyebrow **Ops console**) and, below `md`, a top bar with the menu button, mark, and the word **Admin**. `MessengerDock` returns null when `user.role === "ADMIN"`.
- **Data and copy the page actually calls:** `adminListReservations`, `adminUpdateReservationStatus`, `getReservationStatusMeta`, `RESERVATION_STATUS_OPTIONS`, `ACTIVE_VENDOR_EARNING_STATUSES`, `getReservationItemPricingSummary`, `formatPeso` (line items only), `FULFILLMENT_METHOD_LABELS`, `formatLocationSummary`.
- **Shared ops kit, present and unused by this page:** `AdminPageHeader`, `AdminKpiStrip`, `AdminDataTable`, `AdminDetailDrawer`, `AdminQueueBanner` in `apps/web/src/components/admin/`. Sibling admin routes import `AdminPageHeader`. This page does not.
- **What this surface is:** An admin list of reservations with status chips, a desktop table, a smaller card list, and a Radix dialog for one booking plus lifecycle buttons.
- **Evidence:** Source only. No live UI, no computed contrast, no screen reader pass. Nothing below describes a clicked screen.

## Design Health Score

All 10 heuristics apply. Bands match the other critiques in this folder, on a 0–40 scale: 90%+ Excellent, 70–89% Good, 50–69% Acceptable, 30–49% Poor, under 30% Critical.

| # | Heuristic | Score | What earns the next point |
|---|-----------|-------|---------------------------|
| 1 | Visibility of system status | 2/4 | **F3.** Three different blocks for loading, failed fetch, and no rows. Do not render `0 total · ₱0 active lifecycle value` while `loading` is still true. |
| 2 | Match between system and the real world | 2/4 | **F6** and **F7.** The subtitle should name the statuses it sums, and the costume cell should not say "Multiple items" when the first costume has no name. |
| 3 | User control and freedom | 2/4 | **F2.** A confirm step before any status that `NEXT_ADMIN_STATUSES` cannot leave (cancel, decline, and the step into Completed). Closing the dialog is not a way back. |
| 4 | Consistency and standards | 2/4 | **F5.** Compose this route from `AdminPageHeader`, `AdminDataTable`, and `AdminDetailDrawer`, and run every peso through `formatPeso`. |
| 5 | Error prevention | 2/4 | **F2.** Draw terminal actions apart from forward ones, and pass the `reason` argument `adminUpdateReservationStatus` already accepts. |
| 6 | Recognition rather than recall | 2/4 | **F1** and **F4.** House, rental dates, and the outside-area / vendor-review flags on the row, including below `md`, so the dialog is for proof rather than for recognizing the booking. |
| 7 | Flexibility and efficiency of use | 1/4 | **F1.** A text query (id, renter, costume) and a sort. Bulk action is the point after that, not this one. |
| 8 | Aesthetic and minimalist design | 2/4 | **F10.** Replace the 13-chip wrap with a few phase groups so one cluster is the accent. |
| 9 | Help users recognize, diagnose, and recover from errors | 2/4 | **F3.** A retry in the list region. `toast.error("Failed to load reservations.")` is the only recovery the fetch has today. |
| 10 | Help and documentation | 1/4 | **F16.** Replace "legal lifecycle transitions" with one plain sentence on what the offered **Mark …** button does to the renter and the house. |

**Total: 18/40 (45%) — Poor**

Cognitive load checklist, for an admin trying to inspect one booking:

| Check | Result | Reason |
|-------|--------|--------|
| Single focus | Fail | The `text-4xl` / `text-5xl` title, 13 status chips, a peso total, and a 6-column table all sit in one `space-y-8` stack. Nothing is marked as the booking that needs a decision. |
| Chunking | Fail | `STATUSES` is `""` plus all 12 `RESERVATION_STATUS_OPTIONS`, rendered as one `flex flex-wrap gap-2`. `PENDING_VENDOR_REVIEW` can offer 4 next statuses in a second wrap. |
| Grouping | Pass | Inside the dialog, customer/status/dates/price, costume lines, fulfillment, adjustments, and the controls are separate blocks. The costume, fulfillment, and adjustment blocks share `rounded-xl border bg-muted/20`. |
| Visual hierarchy | Fail | The title is the only large type. Every filter is `text-[10px] uppercase tracking-widest`. The filled chip is whichever status was clicked, not a queue. |
| One thing at a time | Fail | The dialog is where the admin both reads the booking and commits a lifecycle jump. |
| Minimal choices | Fail | 13 filters on the page. Up to 4 status buttons in the dialog, same border, same height, same type size. |
| Working memory | Fail | `AdminReservation` has no vendor or house field, and the page never reads one off `items`. Below `md`, the card drops costume, dates, and email. |
| Progressive disclosure | Pass | The row's only action is **Details** / **View Details**. Line items, proofs, adjustments, and status buttons are inside the dialog. |

**6 failed checks — high extraneous load.** The booking itself is allowed to be complex. The waste is the ungrouped status wall, the missing house, and the small-screen card that cannot be recognized without opening it.

## Design specificity

`.impeccable.md` locks admin ops as curtain-black chrome, eyebrow **Ops console**, page header via `AdminPageHeader`, queues before metrics, `AdminDataTable` for dense rows, and `AdminDetailDrawer` instead of a modal stack. Coral is the primary action. The anti-references are flat admin grids and generic SaaS filler.

The shell matches. The sidebar is the ops rail, **Reservations** is a labeled nav item with `CalendarIcon`, and the active state is `bg-primary text-primary-foreground` when `pathname.startsWith("/admin/reservations")`. Overview is not highlighted, because `/admin` is an exact match.

The page body does not continue that system. It reimplements the header with the same classes as `AdminPageHeader` and leaves the eyebrow on the component's default, **Admin**. Sibling routes set **Platform**, **Trust & safety**, **Finance**, **Compliance**, **Support**, and **Configuration**. The title is **Reservations**. There is no queue banner, no KPI strip, and no drawer. The inspect UI is `Dialog` / `DialogContent` (`sm:max-w-xl`), whose shared styles are a centered zoom panel and `bg-black/80`. `AdminDetailDrawer` is a right-hand `role="dialog"` with its own scroll region and a **Close** button.

Root layout binds `--font-display` to Fraunces and `--font-sans` to Plus Jakarta Sans. This page uses `font-display` for the title, the reservation id, and the price. The design context names Host Grotesk and Source Sans 3. That mismatch is site-wide; this route does not choose a different face. It does choose a generic reservations table wearing the ops type ramp (`text-[10px] tracking-widest`, `rounded-xl`, `bg-card`).

## Overall impression

An admin can see reservation ids, a human status label, a customer name, a first costume name on desktop, dates on desktop, a peso total, and a details button. Opening details shows the renter, the range, the total, each line's `formatPeso` amount plus "per day" or "package / N days", fulfillment method and location, an outside-area line, proof links, and surcharge adjustments. Status buttons are limited to `NEXT_ADMIN_STATUSES`. That is a real ops surface, and it is still a poor tool for inspecting one booking.

The list cannot be searched, sorted, or paged. `adminListReservations()` is a single `GET /api/admin/reservations` with no query. The only filter is status, client-side, over the whole array. The house that owns the costume is not on the row or in the dialog. Below `md` the card keeps id, customer name, status, price, and a full-width **View Details** button, and drops the costume, the dates, and the email. The dialog then omits fields the fulfillment type already has: approval status, fees, windows, and delivery provider.

Changing status is one click. **Mark Cancelled** and **Mark Declined** use the same classes as **Mark Confirmed**. The call is `adminUpdateReservationStatus(id, newStatus)` with no `reason`, even though the function's third argument is `reason`. There is no confirm. After a successful PATCH the row and the open dialog both take the new status, and a toast names the label. If the request throws, the previous status stays and `toast.error` shows `error.message` (an `ApiError` message from the response, or "Request failed") or the fallback "Failed to update reservation status." The transition map has no edge out of Cancelled, Declined, or Completed, so a misclick has no path back on this screen.

A failed load is a toast, "Failed to load reservations.", then the same sentence as a filter miss: "No reservations match this filter." `all` stays `[]`. While the request is in flight the subtitle already says `0 total · ₱0 active lifecycle value`, because that line is outside the skeleton branch.

This was not viewed in a browser. The behavior above is what the source does.

## What's working

- **Status words are shared.** `getReservationStatusMeta` supplies the chip, the filter, and the **Mark …** label. The admin sees "Vendor Review" and "Surcharge Requested", not the enum, and the same map is what the toast repeats after a successful update.
- **Illegal jumps are not offered.** `NEXT_ADMIN_STATUSES` is the only button source. A terminal status renders "This reservation is in a terminal state and has no further legal lifecycle transitions." instead of an empty button row. From **With Renter** onward the map does not offer Cancelled. `actioning` disables the buttons until the PATCH settles, and a thrown error does not write the new status into `all` or `selectedRes`.
- **The open booking keeps its pieces together.** Customer, dates, total, line pricing, fulfillment, proofs, and adjustments are one dialog, not a second route. The list wait is five `Skeleton` rows at `h-20`, not a blank card.

## Priority issues

### F1 — P1 — The admin cannot pick out one booking

**What:** The page loads every reservation once and filters only by status. There is no search field, no sort, no page size, and no house column. `AdminReservation` carries `user_id`, `User.name`, `User.email`, `items`, dates, `total_price`, and `status`. It has no vendor or house field, and the row never reads one from `items`. The costume cell uses `items[0].Costume.name` only.

**Why:** Inspecting a booking starts by finding it. Thirteen status chips do not name a renter, an email, a costume, or a house. The list card is `overflow-hidden` and the table has no `overflow-x-auto` (`AdminDataTable` wraps its table in one). The page `main` is `overflow-y-auto`, so the list can scroll vertically; this pass did not render a long list. The magnifying-glass icon is on **Details**, not on a query.

**Fix:** A query for id, renter name, email, and costume name, plus a sort (newest, or status that still needs a person). Show the house on the row once the payload has it. Keep status as a second control, grouped, not as the only control.

### F2 — P1 — Lifecycle changes are one click, including the irreversible ones

**What:** Each next status is a `h-9` button, `rounded-xl border border-foreground/20`, label `Mark {meta.label}`. `onClick` calls `handleUpdateStatus` immediately. Cancelled and Declined sit in the same wrap as Confirmed and Surcharge Requested when the current status is `PENDING_VENDOR_REVIEW` (four buttons). `CART` can be marked Awaiting Payment or Cancelled from this screen. The PATCH body is `{ status, reason }` in `admin.ts`, and this page never passes `reason`. There is no confirm dialog. The success path updates local state and toasts. `NEXT_ADMIN_STATUSES` has no reverse edge from `CANCELLED`, `REJECTED_BY_VENDOR`, or `COMPLETED`.

**Why:** The label does say **Mark Cancelled**, so this is not a hidden control. It is still an equal-weight control next to the forward step, on a screen that does not show a payment record (the reservation type has none) or `fulfillment.vendor_approval_status` (the fulfillment type has it; the dialog does not render it). A misclick cannot be undone here. Design context says coral for the primary action; these buttons are monochrome, and the coral fill on this page is the active filter chip.

**Fix:** Split forward and terminal actions. Confirm any status that the map cannot leave, and say so in the confirm copy. Require a reason for cancel and decline and pass it through. Use the coral button for the single forward action, not for the filter.

### F3 — P1 — Loading, a failed fetch, and an empty filter tell the same story

**What:** `all` starts as `[]` and `loading` starts true. The subtitle is outside the skeleton branch, so while `loading` is true that line is `0 total · ₱0 active lifecycle value` above five skeletons. The `catch` only calls `toast.error("Failed to load reservations.")`. `finally` sets `loading` to false. The empty branch is `items.length === 0`, and its copy is "No reservations match this filter." The table (and on small screens the card list) still mounts under that sentence. A non-array response is coerced with `(value as { data?: AdminReservation[] }).data || []`, so a payload that is neither an array nor `{ data }` also becomes an empty list and does not toast.

**Why:** An admin can read a transport failure, or a shape the page did not expect, as "no reservations." The toast is easy to miss next to a full empty table, and the header has already shown a peso total of zero before the request finished. There is no retry control.

**Fix:** Keep the subtitle off, or mark it as loading, until the request settles. If the fetch throws, render that in the list region with a retry, and do not use the filter-empty sentence. If a filter is on and the loaded list is simply empty, say which filter, and offer **All**.

### F4 — P2 — The inspect view drops the facts the type already has, and the small card drops the dates

**What:** Details open a centered `Dialog`, not `AdminDetailDrawer`. `DialogContent` in `apps/web/src/components/ui/dialog.tsx` has no `max-h` and no `overflow-y`. The page does not add either. Below `md`, `table` is `hidden` and the card omits costume, both dates, and email. In the dialog, fulfillment renders method labels, `formatLocationSummary` or the literal "Atelier location", `vendor_approval_note`, the outside-area line, and proof URLs. It does not render `vendor_approval_status`, `outbound_fee`, `return_fee`, the window start/end fields, or `delivery_provider`. `vendor_status` and `created_at` on the reservation are unused. Proofs that exist become a row whose link text is **View** (`target="_blank"`).

**Why:** The job on this route is to inspect a booking. The small layout cannot show when the rental is, or which costume, without opening the dialog. The dialog then leaves out the vendor's fulfillment decision, the fees, and the windows. A long item list plus proofs plus adjustments has no scroll contract in the classes this page or `DialogContent` set. The shared drawer already has `flex-1 overflow-y-auto` and a labeled **Close**.

**Fix:** Use `AdminDetailDrawer` for this inspect. Keep costume name and the date range on the small card. In the panel, show vendor approval, fees, windows, and provider beside the method and the address. Name proof links by the handoff ("Outbound dispatch"), which the row label already does, and keep the new-tab cue on the link.

### F5 — P2 — Ops type, generic reservations page

**What:** The page does not import `@/components/admin`. The header is a local copy of `AdminPageHeader`'s classes with eyebrow **Admin** and title **Reservations**. There is no `AdminQueueBanner` for vendor review or surcharge, and the sidebar gives **Reservations** no `badgeKey` (Moderation, Vendors, Disputes, and Payouts have counts). The list is a one-off table plus a one-off card list. Totals use `₱{Number(...).toLocaleString()}`; line items use `formatPeso`.

**Why:** The design context's ops console is queues first, then a dense table, then a drawer. This route is a status cloud and a table. The shell already did the brand work. The page does not use it, so an admin moving from Inventory or Moderation learns a second pattern for the same job (scan a queue, open a row, act).

**Fix:** Build the page from the existing header, table, and drawer. Put a queue count on the statuses that still need a person (`PENDING_VENDOR_REVIEW`, `AWAITING_SURCHARGE_PAYMENT`) rather than a second visual system. Format the header total and the row price with `formatPeso`.

## Persona red flags

The reader is an ops admin inspecting one booking. The name is the job, not a research participant. Alex (speed, bulk, shortcuts) and Sam (keyboard, names, state) show up only where this source trips those jobs.

### Ops admin, inspecting a booking

- They arrive from **Ops console** with ten nav items. **Reservations** has no count. Nothing on the page says which bookings are waiting on vendor review or a surcharge. The subtitle's "active lifecycle value" adds `PENDING_VENDOR_REVIEW`, `AWAITING_SURCHARGE_PAYMENT`, every `ACTIVE_VENDOR_EARNING_STATUSES` value, and `COMPLETED`. It is not a queue.
- They cannot search by reservation id, renter, or costume. The glass icon means **Details**. House is not on the row. On a narrow viewport the card also drops the costume and the dates, so the booking is an id, a name, a chip, and a price until the dialog opens.
- The dialog still does not show whether the vendor approved fulfillment, what the windows are, or what the delivery fee was. Outside area is the sentence "Flagged outside service area" in `text-orange-700` / `dark:text-orange-300`. Adjustment status is the raw enum (`PENDING`, `PAID`, `WAIVED`, `REJECTED`) in uppercase tracking.
- If `DELIVERY_ONLY` is true, `FULFILLMENT_METHOD_LABELS.PICKUP` is the word "Delivery", while a method that is not `"DELIVERY"` still prints "Atelier location". A pickup booking can read as delivery in the heading and atelier in the body. That is the source of the labels, not a rendered example.
- **Mark Cancelled**, **Mark Declined**, and **Mark Confirmed** look the same. One click. No reason. No reverse transition in the map. The toast is the record.
- If the list request fails, the toast says it failed, and the page still says no reservations match the filter. The header has already shown ₱0.
- Keyboard: filters, **Details**, and **Mark …** are real `<button>`s. The dialog close control has `<span className="sr-only">Close</span>`. Filter buttons have no `aria-pressed`. Status chips are 9px uppercase; filter chips are 10px. This pass did not measure contrast or focus rings. Page buttons do not add the `focus:ring` the dialog close uses, and `globals.css` does not remove outlines globally.
- There is no shortcut, no bulk select, and no link from a booking to `/admin/audit`. Power use is "scroll the full array, then click."

## All findings

| ID | Heuristic | Severity | Finding |
|----|-----------|----------|---------|
| F1 | Flexibility; recognition | P1 | No search, sort, or pagination. `adminListReservations()` takes no params. Filter is status only, client-side, over the full array. No house or vendor on `AdminReservation` or in the row. Magnifying glass is the details icon, not a query. |
| F2 | Error prevention; user control | P1 | `NEXT_ADMIN_STATUSES` buttons share one monochrome class and call `adminUpdateReservationStatus(id, newStatus)` with no `reason` and no confirm. Cancelled, Declined, and Completed have no outgoing edge. Local state updates only after the await succeeds. Toast is the only in-UI record. |
| F3 | Visibility; error recovery | P1 | Subtitle shows `0 total · ₱0…` while `loading` is true. Fetch `catch` is only `toast.error("Failed to load reservations.")`. Empty copy is "No reservations match this filter." and the table still mounts. A non-array body that is not `{ data }` becomes `[]` with no toast. No retry. |
| F4 | Recognition | P2 | Below `md`, the card drops costume, dates, and email. Dialog omits `vendor_approval_status`, fees, window fields, `delivery_provider`, `vendor_status`, and `created_at`. Proof control text is **View**. `DialogContent` has no max-height or overflow; `AdminDetailDrawer` has a scroll body and is unused. |
| F5 | Consistency | P2 | Page does not use `AdminPageHeader`, `AdminKpiStrip`, `AdminDataTable`, `AdminDetailDrawer`, or `AdminQueueBanner`. Eyebrow stays **Admin**. Sibling admin pages set a specific eyebrow. Totals use `Number(...).toLocaleString()`; line items use `formatPeso`. Coral fill is the active filter, not the lifecycle action. |
| F6 | Real world | P2 | Costume cell is `costume?.name \|\| "Multiple items"` plus a separate count. A missing name, including `items` undefined ("0 items"), reads as "Multiple items". When the first item has a name, later items appear only as the count. |
| F7 | Real world | P2 | "active lifecycle value" sums `PENDING_VENDOR_REVIEW`, `AWAITING_SURCHARGE_PAYMENT`, `ACTIVE_VENDOR_EARNING_STATUSES` (Confirmed through Returned), and `COMPLETED`. It excludes In Cart, Awaiting Payment, Cancelled, and Declined. Completed is inside a figure called active. |
| F8 | Real world | P2 | With `DELIVERY_ONLY` true, `FULFILLMENT_METHOD_LABELS.PICKUP` is "Delivery". The location line still uses "Atelier location" whenever `outbound_method` or `return_method` is not `"DELIVERY"`. `formatLocationSummary` returns "Location pending" when the snapshot is missing; that path only runs for method `"DELIVERY"`. |
| F9 | Real world | P2 | Adjustment rows title every entry "Outside-area surcharge" and print `adjustment.status` raw. The type's status is `PENDING` \| `PAID` \| `WAIVED` \| `REJECTED`. Reservation statuses go through `getReservationStatusMeta`; adjustments do not. |
| F10 | Aesthetic; recognition | P2 | Thirteen equal `text-[10px] uppercase tracking-widest` filter buttons, no `aria-pressed`. Status chips are `text-[9px]`. Awaiting Payment and Vendor Review share amber classes; Confirmed and Completed share emerald. The words differ; the hue does not. Selected filter is a primary fill with no accessible selected state. |
| F11 | Recognition | P2 | Sidebar lists 10 destinations. `badgeKey` is set for Moderation, Vendors, Disputes, and Payouts only. This page does not read `adminGetOverview` or `statusBreakdown`, and it does not mount `AdminQueueBanner`. |
| F12 | Consistency | P2 | The list card is `overflow-hidden`. The table is `hidden w-full … md:table` with no `overflow-x-auto`. `AdminDataTable` wraps the table in `overflow-x-auto`. Six columns include a `max-w-[200px] truncate` costume name. Not observed in a viewport. |
| F13 | Visibility | P3 | `actioning` sets `disabled:opacity-40` on every next button and does not say which transition is in flight. Success copy is the toast `Reservation status updated to ${label}`. |
| F14 | Aesthetic | P3 | `Dialog` overlay class in the shared component is `bg-black/80` plus zoom. `AdminDetailDrawer` uses `bg-brand-ink/30` and a slide from the right. This page opts into the centered dialog. |
| F15 | Real world | P3 | `fmt` uses `new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })` with no `timeZone`. Missing values return "-". An unparseable string is left to the Date formatter. Fulfillment window fields are not passed into `fmt`. |
| F16 | Help | P3 | Dialog description: "View detailed information and moderate this reservation lifecycle." Footer: "Admin controls respect the same guarded lifecycle transitions used by vendor and renter workflows." Terminal line says "no further legal lifecycle transitions." No status glossary and no link to Audit. |
| F17 | Consistency | P3 | `currency` on `AdminReservation` is unused. Header, table, dialog total, and adjustment amount all prefix `₱` via `toLocaleString()`. `formatPeso` is only the line-item amount. |
| F18 | Aesthetic | P3 | **Details** and **View Details** use `MagnifyingGlassIcon` at `size-3.5`. Button heights are `h-8` (32px) on the row and `h-9` (36px) on status actions. Not measured against a touch target in a browser. |
| H5 | Error prevention | — | Partial credit, already in the score of 2. The map refuses transitions it does not list, terminal statuses render copy instead of buttons, and a failed PATCH does not paint the new status. F2 is the gap that keeps this off a 3. |
| H8 | Aesthetic | — | Partial credit. No gradient text, no side-stripe border, no KPI hero, no nested card grid. The chip wall and the stock dialog are why the score stays 2. |
| CL | Cognitive load | — | 6 checklist failures. High extraneous load on the way to a single booking. Progressive disclosure and dialog grouping are the two passes. |

## Questions skipped: delegated summary run
