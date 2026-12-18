⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/admin/inventory`
- **Page:** `apps/web/src/app/admin/inventory/page.tsx`
- **Layout:** `apps/web/src/app/admin/layout.tsx` (ops sidebar, mobile top bar). Storefront navbar is omitted: `ConditionalNavbar` returns null when the pathname starts with `/admin`.
- **Read set:** `.impeccable.md`, `PRODUCT.md` Users, the page, and one level down — `AdminPageHeader`, `AdminDataTable`, `AdminDetailDrawer`, `ListingPhoto`, plus the inventory types and client calls the page imports (`adminListInventory`, `adminUpdateCostumeStatus`, `adminBulkUpdateCostumeStatus`). Root `apps/web/src/app/layout.tsx` was read only for the font variables those components inherit.
- **Method:** Assessment A from source only. `impeccable detect` was not run. No dev server, no browser, no overlay. Nothing below claims a painted pixel, a measured contrast ratio, or a network response.
- **Expected pattern (admin ops):** search, status chips, sort, vendor join on rows, bulk status with optional reason, audit on every mutation.

Pattern present in this source: debounced search, five status chips, six sort options, vendor name and email on the row and in the drawer, bulk status select plus optional reason, single-item status actions in the drawer. Audit is not present on this surface. The client sends an optional `reason` and the return types are `{ success }` or `{ updated, status, ids }`. The page does not import `adminListAuditLogs`. Whether the server writes an audit row was outside this read set.

## Design Health Score

**19/40 — Poor** (47.5%). Band: 12–19 is Poor. The screen is a real ops table with a completable happy path. The score reflects bulk-moderation gaps in prevention, recovery, and help.

| # | Heuristic | Score | Key issue | Next point |
|---|-----------|-------|-----------|------------|
| 1 | Visibility of system status | 2 | Skeletons, toasts, page count, and a disabled Apply exist. A failed load and the first paint both misreport the list. | F5, F12 → 3 |
| 2 | Match between system and real world | 2 | Drawer verbs (Activate, Hide, Flag) and vendor names match the job. Chips print raw enums; the title is generic “Inventory”. | F7, F15 → 3 |
| 3 | User control and freedom | 2 | Drawer closes on Escape, overlay, and Close. Bulk apply has no undo, and fetches drop the selection and the note. | F1, F2, F4 → 3 |
| 4 | Consistency and standards | 2 | Shared admin table, drawer, and header. Draft, status words, and control names diverge across the same page. | F7, F9 → 3 |
| 5 | Error prevention | 1 | Single-item buttons hide the current status. Bulk Apply defaults to Hidden, with no confirm and an optional reason. | F1, F3 → 2 |
| 6 | Recognition rather than recall | 2 | Vendor, price, stock, and status sit on the row. Last reason, sort date, and a keyboard path into the drawer do not. | F6, F8, F3 → 3 |
| 7 | Flexibility and efficiency of use | 2 | Debounced search, sort, paging, and bulk select are there. Selection cannot span pages, and there is no keyboard path for inspect or apply. | F4, F6 → 3 |
| 8 | Aesthetic and minimalist design | 3 | Dense table, one drawer, no nested cards, no side-stripe accents. The 4xl/5xl title and 9px chip chorus add noise. | F15, F16 → 4 |
| 9 | Error recovery | 2 | Mutation failures toast `e.message` or a fallback and leave the reason in place. A load failure clears the rows and shows filter-empty copy. | F5 → 3 |
| 10 | Help and documentation | 1 | One description sentence. Hidden, Flagged, and Draft are never defined on the page. | F14 → 2 |
| **Total** | | **19/40** | **Poor** | |

### Cognitive load

Checklist failures: **5 of 8 — high** (4+ is the critical band).

- **Chunking — fail.** Five status chips in one group. The table asks the eye to hold ID, costume, vendor, pricing, stock, and status together (six), plus the select column.
- **Visual hierarchy — fail.** The largest type is the page title (`text-4xl` / `md:text-5xl` in `AdminPageHeader`). Flagged is the same chip weight as All.
- **One thing at a time — fail.** One `reason` state feeds the bulk bar and the drawer footer. `onRowClick` calls `setReason("")`.
- **Minimal choices — fail.** The toolbar shows search, five status buttons, and a six-option sort at once. The bulk bar then adds four statuses, a free-text reason, and Apply.
- **Working memory — fail.** “Select all” covers the current `items` array only. `load` replaces the selection with an empty set. No prior reason is on the row. Sort offers Newest/Oldest with no date cell.

Passed: grouping (toolbar, bulk card, drawer sections) and progressive disclosure (detail and description live in the drawer; the bulk bar renders only when `selected.size > 0`).

### Emotional journey

The peak should be a deliberate status decision the operator can stand behind. The source’s end of that moment is a short toast (`Item marked as hidden` / `Updated N listings`), a cleared note, and a cleared selection. The valley is Apply while the select still shows its initial value, `HIDDEN`, with the reason field optional and no confirm step in the component tree.

## Design specificity

**Partly authored.** The shell matches this product’s ops console. The moderation surface itself could be dropped onto another marketplace admin with a find-and-replace of the word costume.

**Authored for SnapCos (source):** curtain-black sidebar (`oklch(0.17 0.02 30)`, eyebrow “Ops console”, coral active pill), `page-bg` shell and `bg-muted/40` main, `rounded-xl` table and drawer, `bg-primary` on Apply, `font-display` titles, peso pricing via `formatPeso`, listing photo on the row, vendor house name joined onto the costume. The drawer is the specified inspect surface (slide-over with footer actions). This follows the admin inventory row in `.impeccable.md`, which is the tighter spec than `PRODUCT.md`’s older note that inventory reuses the marketplace card grid.

**Interchangeable:** the H1 is “Inventory” with the default eyebrow “Admin” and the description “Search, filter, and moderate costumes across the marketplace.” Status chips render `ACTIVE` / `HIDDEN` / `FLAGGED` / `DRAFT` in emerald, amber, and destructive utility colors. Those hues are not the coral / gold / curtain-black system the brand uses for action and structure. Nothing on the page uses the house voice of “Housekeeping” or “Looks on the floor.”

**Type:** `.impeccable.md` names Host Grotesk and Source Sans 3. `PRODUCT.md` names Fraunces and DM Sans. The root layout loads Fraunces as `--font-display` and Plus Jakarta Sans as `--font-sans`. The page inherits that pair; it does not choose a third face of its own.

**Deterministic scan:** skipped. Detect CLI was not run.

**Visual overlays:** none. No live page was opened, so no overlay injection was attempted.

## Overall impression

A moderator can search, filter, sort, see which house owns a costume, select rows, and change status without leaving this route. That is the right skeleton. The bulk path is the reason the page exists, and it is the weak part: Apply is aimed at Hidden before anyone touches the select, the note is optional and shared with the drawer, “Select all” means this page and then disappears on the next fetch, and a failed request looks like an empty catalog. Fix those four behaviors before restyling the title.

## What's working

- **The ops pattern is actually in the file.** Search is debounced 250ms and sent as `q`. Status chips and sort reset the page to 1. Vendor `business_name` or `name`, plus email, is a column and a drawer block, including `vendor_status` when the payload has it. Bulk status posts `ids`, `status`, and `reason`.
- **Inspect stays beside the work.** `AdminDetailDrawer` is a right-hand dialog with Escape, an overlay close, a labeled Close button, and the actions pinned in the footer. Opening it does not navigate away from the table.
- **The single-item path refuses a no-op.** Activate, Hide, and Flag each render only when `drawerItem.status` is something else. The row still shows a photo, a peso amount, and a pricing label (`per day` or `package / N days`), so the record reads as a costume.

## Priority issues

### F1 · P1 — Bulk Apply defaults to Hidden and does not ask

- **What:** `bulkStatus` is initialized to `"HIDDEN"`. The bar’s only commit control is “Apply status”. There is no confirm step, no list of names, and the reason input’s placeholder is “Reason (optional)”.
- **Why:** This is the high-stakes action. One click can hide every checked row on the page, and the control is already aimed at hide. A wrong bulk hide is the kind of outcome an operator escalates.
- **Fix:** Require an explicit status choice (no preselected destructive value). Confirm with the count and the target word. Require a reason for Hidden and Flagged. Keep Active’s reason optional.

### F2 · P1 — One reason field serves two actions, and opening a row clears it

- **What:** `reason` is a single `useState`. The bulk input and the drawer input both bind to it. `onRowClick` sets it to `""` before the drawer opens.
- **Why:** An operator who writes a note, then checks a listing, loses the note. A note typed in the drawer is also what Apply would submit while the bar is open. The mutation payload is the audit note; mixing the two fields attaches the wrong sentence.
- **Fix:** Split `bulkReason` and `drawerReason`. Leave the bulk note alone when a row opens. Label each field with the action it will be stored on.

### F5 · P1 — A failed load is shown as an empty catalog

- **What:** `load`’s `catch` toasts “Failed to load global inventory.”, then `setItems([])` and `setTotal(0)`. `AdminDataTable` has no error prop. With `loading` false and zero rows it renders “No items found.” and “Try adjusting search or status filters.”
- **Why:** The recovery copy diagnoses a filter problem. The operator may clear a correct Flagged chip, or believe the marketplace has nothing to moderate. The toast and the empty panel disagree.
- **Fix:** Keep a distinct error flag and the previous rows. Put the failure sentence and a Retry button in the table body. Use the empty copy only when the request succeeded with `total === 0`.

### F3 · P1 — “Select all” is the current page, with no partial state

- **What:** The header checkbox’s accessible name is “Select all”. `onToggleSelectAll` fills or clears a set from the current `items` only. `checked` is true only when every current row is in the set. There is no `indeterminate` when the selection is partial.
- **Why:** A bulk moderator will read the label as the filtered result set. Checking it and applying changes twenty rows (`pageSize` is fixed at 20) while the header still shows the full `total`. A partial check looks unchecked to the accessibility tree.
- **Fix:** Name it “Select this page” and show “{n} on this page”. Set `indeterminate` for a partial set. If cross-page select is in scope, say so in the bar and do not imply it here.

### F6 · P1 — The drawer opens only from a click on the row

- **What:** `AdminDataTable` puts `onClick` on the `<tr>` and sets `cursor-pointer`. The row has no `tabIndex`, no keyboard handler, and no inner “View” control. Focusable elements in the row are the checkbox (click stopped) and whatever native controls a cell might add. This page’s cells do not add one.
- **Why:** Keyboard and switch users can change status in bulk and cannot inspect the costume, vendor, or description first. The careful path and the fast path are split by input device.
- **Fix:** Add a row action button (“Review”) that opens the drawer, and activate it from Enter when the row is focused. Move focus into the dialog (see F10).

## Persona red flags

Primary action walked from source: filter the list, select listings, optionally inspect one, apply a status with a reason. Personas are Alex and Sam (admin / data-heavy pair from the rubric) and Rhea, from `PRODUCT.md` Admins: a platform operator who moderates inventory in a console that should match the rest of the surface.

### Alex — impatient power user

- **Default Hidden.** Alex selects a page and hits Apply without opening the select. The initial option is Hidden. There is no confirm to catch that.
- **Selection dies on the next page.** `load` clears `selected` after every successful fetch, including page changes. Multi-page bulk means apply, then reselect, one page at a time. There is no range-select logic in the table.
- **No accelerators.** Nothing in the page handles a shortcut for select, apply, or next page. The pager is two icon buttons.
- **Inspect punishes the batch.** Opening a row to sanity-check a name clears the reason already typed in the bar.
- **The toast is the end.** Success copy reports a count or a lowercased status. It does not offer undo. Reversing means building the selection again.

### Sam — keyboard and screen-reader user

- **Search and sort have no accessible name.** The search field relies on its placeholder. The sort `<select>` has no label and no `aria-label`.
- **Status chips do not expose pressed state.** Selected vs idle is a class change (`border`, `bg-background`, `shadow-sm`). There is no `aria-pressed`.
- **Row checkboxes are named by id.** The accessible name is "Select row" plus the numeric id. The costume name is in another cell, so the checkbox announcement does not carry it. The control is `size-3.5` (14px).
- **Pager buttons have no names.** Previous and next are `ChevronLeftIcon` / `ChevronRightIcon` inside `size-8` buttons (32px), with no `aria-label`.
- **The dialog is unlabeled in code, and focus is not moved.** `AdminDetailDrawer` sets `role="dialog"` and `aria-modal="true"`. It does not set `aria-labelledby` on the title. The effect listens for Escape and sets `document.body.style.overflow`; it does not focus the panel, trap Tab, or restore focus on close. Combined with F6, the inspect flow has no keyboard entry and no focus management once opened.
- **Status color is backed by a word, at 9px.** `StatusChip` prints the enum, so state is not color alone. The word is `text-[9px] uppercase tracking-widest`, which is a poor reading size. Contrast of the emerald / amber / destructive pairs was not measured.

### Rhea — platform operator (project persona)

- **The console chrome matches; the page title does not.** The sidebar is the curtain-black ops rail. The page still introduces itself as “Admin / Inventory” plus a generic marketplace sentence, which is the voice `PRODUCT.md` says the brand should avoid.
- **Vendor context is on the row, and the moderation history is not.** Rhea can see the house name and email without opening the drawer. She cannot see why a listing is already Flagged: `AdminInventoryItem` has no reason or audit field, and the drawer does not link to `/admin/audit`.
- **Draft is a bulk-only status.** The drawer offers Activate, Hide, and Flag. The bulk select also offers Draft. Demoting a live listing to a vendor draft is possible from the bar and unexplained next to the single-item actions.
- **Flagged is not the front door of this page.** Overview queues track `flaggedCostumes`, and the layout folds that count into the Moderation badge. Inventory’s own nav item has no badge, and the Flagged chip has no count. Rhea must already know to press Flagged.
- **A bad fetch looks like a clean queue.** The empty state tells her to adjust filters (F5). That is the wrong reassurance at the moment she is deciding whether anything needs moderating.

## All findings

24 findings. P0: 0. P1: 6. P2: 8. P3: 10. Uncapped; each row is one defect.

| ID | P | H | Where | What | Fix |
|----|---|---|-------|------|-----|
| F1 | P1 | 5, 3 | `page.tsx` bulk bar | `bulkStatus` initial value is `HIDDEN`. Apply has no confirm. Reason placeholder says optional. | No preselected destructive status. Confirm count and target. Require a reason for Hidden and Flagged. |
| F2 | P1 | 3 | `page.tsx` `reason` | Bulk input and drawer input share one state. Row click sets `reason` to `""`. | Separate the two notes. Do not clear the bulk note on inspect. |
| F3 | P1 | 5, 6 | `AdminDataTable` header checkbox | Accessible name is “Select all”. Handler selects current `rows` only. No `indeterminate`. | Rename to this page, show the count, set `indeterminate` when partial. |
| F4 | P1 | 3, 7 | `page.tsx` `load` | Successful fetch always `setSelected(new Set())`, including page, filter, sort, search, and post-mutation reload. | Keep the set until an explicit clear. After a successful apply, clear and say so. |
| F5 | P1 | 1, 9 | `page.tsx` `load` catch, `AdminDataTable` empty branch | Failure toasts and then renders the filter-empty panel because items and total are zeroed. | Separate error UI with Retry. Reserve empty copy for a successful zero. |
| F6 | P1 | 6, 7 | `AdminDataTable` row | Drawer opens from `<tr onClick>` only. Row is not focusable and has no keyboard handler or review button. | Add a “Review” control and a keyboard activation path. |
| F7 | P2 | 2, 4 | `StatusChip`, filter chips, drawer, bulk select | Filters say Active/Hidden/Flagged/Draft. Chips print `ACTIVE` and the raw enum. Drawer omits Draft; bulk includes it. Placeholders differ (“Reason (optional)” vs “Reason for status change (optional)”). | One status map for label, tone, and verb. Offer Draft in the drawer or explain the bulk-only demotion. |
| F8 | P2 | 6 | `page.tsx` mutations, `AdminInventoryItem` | UI does not show an audit entry, a previous reason, or a link to `/admin/audit`. The item type has no reason field. Client return types carry no audit id. Server write was not read. | Show the last note when the API provides it. After success, link the toast to the audit list for that costume. |
| F9 | P2 | 4, 6 | Search `Input`, sort `<select>`, pager buttons | Search has placeholder only. Sort has no label. Pager buttons are icon-only with no `aria-label`. | Label all three. Use “Previous page” and “Next page”. |
| F10 | P2 | 6 | `AdminDetailDrawer` | `role="dialog"` without `aria-labelledby`. Effect does not move focus, trap Tab, or restore focus. | Point the dialog at the title, focus the close or the heading on open, restore focus on close. |
| F11 | P2 | 6 | Table columns vs `SORT_OPTIONS` | Newest/Oldest/Name/Stock sort is offered. `created_at` and `updated_at` are on the type and never rendered, so the sort key is invisible. | Add a date column, or name the date in the sort label and in the drawer. |
| F12 | P2 | 1 | Header `total`, `AdminDataTable` loading branch | `total` starts at 0, so the header reads “0 listings” until the first response. The loading branch returns five skeletons and omits the footer, so the pager unmounts on every refetch. | Hold the count back until a response. Keep the pager chrome during load; mark the table busy. |
| F13 | P2 | 7 | Page-level keyboard model | No shortcut for apply, select page, or next page. Bulk efficiency is pointer-driven aside from tabbing native controls. | Add shortcuts that mirror the visible buttons, and document them in the bar. |
| F14 | P2 | 10 | Page header and chips | Hidden, Flagged, and Draft are not defined. The description restates the toolbar (“Search, filter, and moderate”). | One line under the chips: what each status does to marketplace visibility. Drop the repeated sentence. |
| F15 | P3 | 2, 8 | `AdminPageHeader` usage | Eyebrow stays the default “Admin”. Title is “Inventory” at `text-4xl md:text-5xl`. Copy is generic SaaS. | Pass an ops eyebrow and a house-voice title at a fixed app-UI size. Say what moderation changes for renters. |
| F16 | P3 | 8 | `StatusChip` | `text-[9px] uppercase tracking-widest`. Active is an emerald border with no fill; Flagged, Draft, and the else branch (Hidden) have fills. Tones are emerald/amber/destructive, outside coral/gold/ink. | Use one chip scale at a readable size. Map tones onto the brand neutrals and gold/amber, with the word still present. |
| F17 | P3 | 6 | `ListingPhoto` in the table; row checkbox | Table photo is called with `alt=""`. Checkbox name is the numeric id. Hit area is 14px. | Alt the costume name, or mark the image decorative and put the name on the checkbox. Enlarge the checkbox hit area. |
| F18 | P3 | 3 | `readStatusFromUrl` | Status is read inside the `useState` initializer and returns `""` when `window` is undefined. No effect writes chip changes to the URL. Deep-link result was not observed in a browser. | Sync `status` to the query after mount, and write it when a chip changes, the way browse state is URL-driven elsewhere. |
| F19 | P3 | 6 | Row and drawer vs the item type | UI uses `category` and ignores `category_label`. `deposit_amount` is never shown. Package `detail` (unused-day discount, extra-day charge) is computed by `getCostumePricingSummary` and dropped; the cell shows amount and label only. | Prefer `category_label` when present. Show deposit and package detail in the drawer. |
| F20 | P3 | 7 | Pager and page size | `pageSize` is fixed at 20 with no control. Pager targets are `size-8` (32px). | Offer a page-size control. Make pager targets at least 44px on the mobile admin bar’s breakpoint. |
| F21 | P3 | 8 | Root layout fonts, inherited | `--font-display` is Fraunces and `--font-sans` is Plus Jakarta Sans. `.impeccable.md` specifies Host Grotesk and Source Sans 3. `PRODUCT.md` specifies Fraunces and DM Sans. | Pick one pair in the design context and load that pair so this page inherits it. |
| F22 | P3 | 6 | Costume and vendor cells | Name truncates at `max-w-[220px]`, vendor at `max-w-[160px]`, with no `title` attribute. Full name is only in the drawer, which F6 makes click-only. | Expose the full string on hover/focus, or stop truncating below a readable length. |
| F23 | P3 | 3 | Success toasts | Single: `Item marked as ${next.toLowerCase()}`. Bulk: `Updated ${res.updated} listings`. Neither names a costume, compares `updated` to the requested id count, nor offers a reverse action. | Name the status in title case, include the count requested, and offer a path back. |
| F24 | P3 | 4, 8 | `AdminDataTable` checkbox | `accent-[hsl(var(--primary))]` wraps `--primary`. In `globals.css`, `--primary` is an `oklch(...)` value, so the declaration is not a valid `hsl()` color as written. Painted accent was not observed. | Set `accent-color` to the oklch token directly. |

## Questions skipped: delegated summary run
