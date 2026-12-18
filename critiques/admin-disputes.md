⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/admin/disputes`
- Page: `apps/web/src/app/admin/disputes/page.tsx` (client component, H1 "Disputes")
- Shell: `apps/web/src/app/admin/layout.tsx`. Storefront navbar is hidden: `ConditionalNavbar` returns null when `pathname.startsWith("/admin")`. Desktop chrome is the curtain-black ops sidebar. Under `md`, a bar shows a menu button, the mark, the static word "Admin", and the theme toggle. `MessengerDock` returns null when `user.role === "ADMIN"`.
- One level out: `AdminPageHeader`, `AdminDataTable`, `AdminDetailDrawer`, `Input`, plus `adminListDisputes` / `adminGetDispute` / `adminCreateDispute` / `adminUpdateDisputeStatus` / `adminAddDisputeMessage` in `apps/web/src/lib/admin.ts`. Status rules cited below are the matching branches in `apps/backend/src/services/DisputeService.ts` and `AdminController`.
- Evidence is that source. No detector run, no dev server, no browser. Nothing below is a measured contrast ratio, a toast duration, or a network trace.

## Design Health Score

Cognitive load is **high** (6 of 8 checklist items fail).

| Check | Result |
| --- | --- |
| Single focus | Fail. The header action opens a new dispute while the job on this route is to rule on one. Inside the drawer, the footer asks for a resolution note, a status, and a timeline message together. |
| Chunking | Fail. That footer is a note field, four status buttons, a message field, and Send. The filter bar is six options. |
| Grouping | Pass. Filters share one segmented control. Opener and Against sit in a two-column grid. Messages stack under a Timeline label. |
| Visual hierarchy | Fail. The loudest type is the 4xl/5xl title "Disputes". In the drawer, Send is the only coral button. IN REVIEW, RESOLVED, CLOSED, and OPEN are the same outline button. |
| One thing at a time | Fail. Reading the case, writing the reason, changing status, and posting a message are one surface. |
| Minimal choices | Fail. Six filters are visible at once: Needs action, Open, In review, Resolved, Closed, All. The four status buttons are undifferentiated. |
| Working memory | Fail. `list` and `getById` include reservation status, total price, start date, and end date. The table and the drawer never render them. Search does not say which fields it matches. |
| Progressive disclosure | Pass. The queue stays a table. The case opens in a drawer. Create is a second drawer. |

| # | Heuristic | Score | Key issue | Findings that earn the next point |
| --- | --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | Skeletons, toasts, a filled filter, and "Page n of n" exist. A failed load renders the empty queue. Every refetch swaps the table for skeletons. The in-flight status button only disables. | F4, F9 → 3 |
| 2 | Match between system and real world | 2 | Filters use sentence case. Chips, footer buttons, the toast, and the create fields speak in enums and raw ids. RESOLVED and CLOSED look the same. | F5, F11 → 3 |
| 3 | User control and freedom | 2 | Escape, the overlay, and Close leave the drawer. OPEN can put a case back. The note is discarded on close, and a cleared note is not what gets stored. | F1, F2, F19 → 3 |
| 4 | Consistency and standards | 2 | The page uses the admin header, table, and drawer. One status is spelled four ways on this screen, and the page's buttons skip the shared focus ring. | F11, F17 → 3 |
| 5 | Error prevention | 1 | Empty reservation id and subject toast before create. The current status button is disabled. RESOLVED and CLOSED need no reason and no confirm. A non-numeric against-id is dropped. The composer stays up after CLOSED. | F1, F5, F10 → 2 |
| 6 | Recognition rather than recall | 2 | Subject, parties, and reservation number are on the case. The rental facts, search scope, and field names are not. Rows give the pointer a click and the keyboard nothing. | F3, F6, F14 → 3 |
| 7 | Flexibility and efficiency of use | 1 | Search and filters exist. Search misses the identifiers printed on the row. There is no keyboard open, no bulk action, and no jump to the reservation or the audit row. | F6, F7, F21 → 2 |
| 8 | Aesthetic and minimalist design | 2 | The table is three columns and the shell is quiet. Six equal filters, four equal rulings, and 9px status chips compete with the case. | F12, F13, F20 → 3 |
| 9 | Error recovery | 2 | `ApiError.message` is toasted when present ("Reservation not found", "Cannot add messages to a closed dispute"). The load failure and the filtered zero reuse "No disputes" and offer no retry. | F4, F9, F10 → 3 |
| 10 | Help and documentation | 1 | The header sentence is "Admin-managed dispute queue and timeline." Needs action, the resolution note, and CLOSED versus RESOLVED are unexplained. | F12, F10, F29 → 2 |
| **Total** | | **17/40** | **Poor** | |

17/40 is 42.5%. Poor is the 12–19 band. No heuristic is `n/a`. This is an ops task page, so flexibility and help stay scored. The admin can open a row and set a status. The ruling itself is what scores as Poor: the rental is off-screen, the reason is optional, and the way back is another status button.

## Design specificity

**Ops shell is SnapCos. The dispute body is a generic ticket queue.**

The shell matches the admin patterns in `.impeccable.md`: curtain-black sidebar (`oklch(0.17 0.02 30)`), eyebrow "Ops console", coral active nav, amber count badges on inactive items, `AdminPageHeader`, `AdminDataTable`, `AdminDetailDrawer`, `rounded-xl`, and a coral primary ("Open dispute"). The page eyebrow is "Support".

The work surface could ship on any support tool. A subject column, a status chip, a party column, a search box, six filters, and a slide-over with a timeline and four status buttons never mention a costume, a house, dates, or money. The design context asks trust to lead and the collection to stay central. This decision shows a reservation number and hides the reservation payload the API already attached.

Display type is `font-display`, bound in the root layout to Fraunces. Body is Plus Jakarta Sans (`--font-sans`). The design context names Host Grotesk and Source Sans 3. This page inherits that sitewide pairing on the H1 and the drawer title.

Deterministic scan: skipped. Live browser and overlay: skipped.

## Overall impression

An admin who already knows the reservation can get a case open, read the messages, and set a status. The path feels like a competent queue until the ruling. The drawer footer treats "close this dispute" as a peer of "send a chat line", and Send is the button with the coral fill. RESOLVED and CLOSED share one visual treatment. The service, not the screen, is what makes CLOSED special: `addMessage` rejects a closed dispute.

High-stakes decisions need a visible reason and a way back. The reason is an optional single-line placeholder, "Resolution note". The way back is the OPEN button, drawn like the other three, with no undo on the toast. The toast copies `Dispute marked ${next.toLowerCase()}`, so a review ruling announces "Dispute marked in_review". The rental the ruling is about (status, price, dates) is on the `AdminDispute.reservation` type and in both service includes, and the page never prints it.

The emotional end of a close is a top-right toast (`Toaster` is `position="top-right"` in the root layout) and a drawer that still looks like a chat. The case does not restate the reason as a committed decision.

## What's working

- The case uses `AdminDetailDrawer`: Escape calls `onClose`, the overlay button is named "Close drawer overlay", Close is a labeled button, and body scroll locks while the drawer is open. A failed status update or a failed message leaves the drawer open and toasts `e.message` when the throw is an `Error`. A failed create leaves the create drawer open with the typed values still in state.
- The default slice is the open work. `status` starts as `""`, the request omits it, and `DisputeService.list` then limits to `OPEN` and `IN_REVIEW`. The control for that slice is labeled "Needs action". "All" is a real value the service treats as unfiltered. Results are ordered `created_at DESC`.
- The timeline shows an author (name, email, or `User #id`), a timestamp, and the body with `whitespace-pre-wrap`. The table status is a word, so the state is not color alone. The selected filter is a filled coral pill. Pagination prints the page and the total.

## Priority issues

### F1 · P1 — A ruling is one click, with the reason optional

- **What:** The drawer footer maps `IN_REVIEW`, `RESOLVED`, `CLOSED`, and `OPEN` to `setDisputeStatus` on click. The note is sent only as `note || undefined`. Nothing asks the admin to confirm. Nothing on the button says that `CLOSED` is the status `addMessage` rejects, or that `RESOLVED` still accepts messages. The current status is `disabled`. The other three, including OPEN, use one outline class.
- **Why:** Closing or resolving a rental dispute is the decision. The screen lets it happen with an empty reason. OPEN is a way back only in the sense that the control exists; it is not labeled undo, and the success toast does not offer it. After the toast, the admin has to know that OPEN is the reverse.
- **Fix:** Require a non-empty reason before RESOLVED or CLOSED. Confirm with the subject, the reservation number, and one sentence on what that status does to later messages. Toast the sentence-case status and the reason, with Undo set to the previous status. Keep IN REVIEW and OPEN lighter than the two terminal actions.

### F2 · P1 — The reason cannot be saved, or cleared, on its own

- **What:** `setNote` only updates React state. The note is posted inside `adminUpdateDisputeStatus`. The button for the current status is disabled, so a correct status has no save. An empty field becomes `undefined` and is omitted. `updateStatus` writes `resolution_note` only when the argument is not `undefined`, so a cleared field leaves the stored note in place. A whitespace-only field is truthy, gets trimmed, and is stored as `null`. Closing the drawer drops an unsaved note with no prompt (F19).
- **Why:** The admin can believe the reason they typed is the reason on the case. It is not, until they also change the status. They can also believe clearing the field erased it. An empty clear does not.
- **Fix:** Save the note as its own action. Send `null` when the field is cleared so the stored reason actually clears. Warn before close when the note or the message differs from what was loaded.

### F3 · P1 — The ruling hides the rental

- **What:** The drawer title is the subject. The description is `Reservation #${id}`. The body shows status, opener, against, and messages. `getById` includes `reservation.status`, `total_price`, `start_date`, `end_date`, and `user_id`. None of those are rendered. The description is plain text, with no link to `/admin/reservations`.
- **Why:** The admin is deciding a costume rental. Dates, price, and reservation status are the facts of the dispute. They have to leave, or remember them, to rule. The payload already has them.
- **Fix:** Put the rental under the title: dates, price, reservation status, and a link to that reservation. Keep the parties beside it.

### F4 · P1 — A failed load looks like an empty queue

- **What:** `load` on catch toasts "Failed to load disputes.", then `setRows([])` and `setTotal(0)`. `AdminDataTable` then takes the empty branch: "No disputes" and "Opened disputes will appear in this queue." There is no retry control. The toast is the only signal that the list failed.
- **Why:** This is the queue an admin uses to see what still needs a ruling. A failed fetch and a quiet day render the same card. Missing the toast means walking away from open disputes.
- **Fix:** Keep the last good rows when a refresh fails. On a first-load failure, render an error state that quotes the API message and offers Retry. Reserve the empty card for a real zero.

### F5 · P1 — A new dispute is filed by raw id, and a bad against-id is dropped

- **What:** The create drawer is four placeholder inputs: "Reservation id", "Subject", "Against user id (optional)", "Initial message (optional)". No labels, no lookup, no preview of the reservation or the person. Client validation toasts "Reservation id and subject are required." A non-numeric against value is truthy, `Number(...)` is `NaN`, and `JSON.stringify` writes `null`. The controller then stores `against_user_id` as null. The success toast is "Dispute opened". A numeric id that does not match a user does throw "Against user not found", and that message is toasted.
- **Why:** Filing a dispute names a person. The form never shows who that id is, and a typo that is not a number silently files the case against nobody.
- **Fix:** Look the reservation up before create and show its dates, price, renter, and house. Pick Against from those people. Block submit until that preview is on screen. Reject a non-numeric against value in the form instead of sending null.

## Persona red flags

Primary action: an admin opens a dispute and resolves it. Rubric personas for a dashboard are Alex and Sam. Riley is included because the ruling is a high-stakes edge. `.impeccable.md` Users are boutique vendors, so no vendor persona is walked through this ops screen.

**Alex, impatient admin.** Wants the case for a reservation number or a name, then a fast ruling.

- The search placeholder is "Search disputes…". `DisputeService.list` applies `q` to `subject` and `resolution_note` only. The reservation number and the Against name printed on the row are not in that query (F6).
- The table has no opened time, even though the query is `created_at DESC`, and no opener (F22). Triage is subject, a 9px enum, and a name.
- Rows are `tr` clicks. There is no shortcut and the table's selectable mode is unused (F7).
- Four identical status buttons. Send is the coral one (F13). Enter in the message field does not send, because the footer is not a form (F31).

**Sam, keyboard and screen reader.** Needs to reach the case and the ruling without a pointer.

- `AdminDataTable` puts `onClick` on the `tr` and adds no `tabIndex`, button, or key handler. The open-case action is pointer-only (F7).
- Pagination is two icon buttons, `p-1.5` around a `size-3.5` chevron, with no accessible name (F16).
- Filter buttons do not set `aria-pressed`. The selected one is the coral fill (F15).
- `AdminDetailDrawer` sets `role="dialog"` and `aria-modal="true"` and never moves focus, never traps it, and never sets `aria-labelledby`. The page's Open dispute button stays in tab order, and `showCreate` is independent of `drawer`, so a second drawer can mount. Both use `z-[120]` (F8).
- Create, search, note, and message inputs use placeholder as their only name (F14). The page's own buttons do not add a `focus-visible` ring (F17). `Input` and the drawer Close button do.

**Riley, pushing the ruling.** Tries the empty note, the bad id, the closed composer, and a refresh.

- Clear the note, click RESOLVED: the empty string is omitted, and the stored note stays (F2).
- Type `abc` as Against and create: the id becomes null and the toast says the dispute opened (F5).
- Set CLOSED, then Send: the composer stays enabled; `addMessage` throws "Cannot add messages to a closed dispute"; the toast is that message (F10).
- Type a note and close the drawer, or refresh: the note lives in component state until a status click (F19, F2).
- Kill the list request: the card says "No disputes" (F4). Filter to Resolved with zero rows and the same sentence says opened disputes will appear (F9).

## All findings

Thirty-one findings. The five priority issues are F1, F2, F3, F4, and F5. F6 through F10 are also P1. They stay in the table so the priority list stays on the ruling, the reason, the missing rental, the false empty, and filing against the wrong person.

| ID | P | H | Where | What | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | P1 | 5, 3 | Drawer footer status buttons | IN REVIEW, RESOLVED, CLOSED, and OPEN call `setDisputeStatus` on click. The note is optional. No confirm. OPEN is the only reverse, and it matches the others. CLOSED's message block is server-only. | Require a reason for RESOLVED and CLOSED, confirm with the consequence, and put Undo on the toast. |
| F2 | P1 | 3, 5 | Resolution note input | The note posts only with a status change. The current status button is disabled. `note \|\| undefined` omits an empty clear, so the stored note remains. Whitespace trims to null. | Save the note on its own. Send null when the field is cleared. |
| F3 | P1 | 6 | Drawer body | Reservation status, price, and dates are on the get payload and are not rendered. The reservation number is plain text. | Show those fields and link the reservation. |
| F4 | P1 | 1, 9 | `load` catch | Failure toasts, then sets rows and total to 0. The empty card says "No disputes" / "Opened disputes will appear in this queue." No retry. | Keep an error state with the API message and Retry. Do not reuse the empty card. |
| F5 | P1 | 5, 2 | Create drawer | Placeholder ids, no preview. Non-numeric against becomes NaN, JSON null, and a dispute with no counterparty. A missing numeric user does toast "Against user not found". | Preview the reservation and the person. Reject a non-numeric against id in the form. |
| F6 | P1 | 6, 7 | Search input | Placeholder "Search disputes…". The service matches `subject` and `resolution_note` only. | Say that, or also match reservation id, name, and email. |
| F7 | P1 | 6, 7 | `AdminDataTable` row | `onClick` on `tr`. No keyboard activation. Selectable mode is unused. | Make the row a link or a button, and support Enter. |
| F8 | P1 | 3, 6 | `AdminDetailDrawer` | Dialog does not move focus, trap it, or set `aria-labelledby`. Background controls stay tabbable. `drawer` and `showCreate` can both be true at `z-[120]`. | Move focus in, trap it, label the dialog from the title, and allow one drawer. |
| F9 | P1 | 1, 9 | Empty copy | The same two sentences render for a filtered zero and a search miss. | Name the active filter or query, and offer a clear. |
| F10 | P1 | 5, 9 | Message composer | Send stays enabled when status is CLOSED. The service throws "Cannot add messages to a closed dispute". | Hide or disable Send on CLOSED, and say why. |
| F11 | P2 | 2, 4 | Chip, filters, buttons, toast | Chip prints `OPEN` / `IN_REVIEW`. Filters say "In review". Buttons say "IN REVIEW". Toast says "in_review". RESOLVED and CLOSED share one emerald chip. OPEN uses `text-destructive`. | One sentence-case label per status. Separate the two terminal states. Stop painting OPEN as a failure. |
| F12 | P2 | 8, 10 | `STATUS_FILTERS` | Six pills. Default "Needs action" is the omitted-status query (OPEN and IN_REVIEW). That is not written down. "Open" is a subset of it. | Define Needs action in the control. Group the terminal filters. |
| F13 | P2 | 8 | Drawer footer | Send is `bg-primary`. The four rulings are identical outline buttons. | Make the terminal ruling the primary, and Send secondary. |
| F14 | P2 | 6 | Search, note, message, create fields | Placeholder is the only name. It disappears once there is a value. | Visible labels, wired with `htmlFor` / `aria-label`. |
| F15 | P2 | 6 | Filter buttons | No `aria-pressed`. Selection is the coral fill. | Set `aria-pressed` on the active filter. |
| F16 | P2 | 7 | Table footer | Icon chevrons, `p-1.5`, `size-3.5`, no accessible name. Page size is fixed at 20. | Name Previous and Next. Enlarge the target. |
| F17 | P2 | 4 | Page buttons | Open dispute, filters, status, Send, pagination, and Create omit `focus-visible`. They are not the shared `Button`. | Use the shared button focus ring. |
| F18 | P2 | 1 | `load` | Every fetch, including the post-status refresh and the 250ms search debounce, sets `loading` and replaces the table with five skeletons, footer included. Status buttons disable with no in-flight label. | Keep the rows and mark the row that is updating. |
| F19 | P2 | 3 | Drawer `onClose` | `setDrawer(null)` drops a dirty note and an unsent message. Next `openDrawer` replaces them from the server. | Confirm when either field is dirty. |
| F20 | P2 | 8 | `StatusChip` | `text-[9px]`, uppercase, `tracking-widest`. The row's secondary line is `text-[11px]`. | Set status in the body size used for the row meta. |
| F21 | P2 | 7, 6 | Drawer description | Reservation id is text. `dispute.create`, `dispute.status_update`, and `dispute.message_add` are audited in the service and not linked from the case. | Link the reservation and the audit entries for this id. |
| F22 | P2 | 6, 1 | Table columns | Columns are subject, status, and against. Opener and `created_at` are absent. Order is newest `created_at` first. | Show opened time and opener on the row. |
| F23 | P2 | 1 | Admin layout gate | `isAuthLoading`, a missing user, or a non-admin returns `null` while the effect redirects. The shell has no loading status. | Render a skeleton until the role is known. |
| F24 | P3 | 1 | Sidebar `NavBadge` | The badge is omitted when the item is active, so the open-dispute count disappears on this page. The table total remains. | Keep the count on the active item. |
| F25 | P3 | 1 | Mobile admin bar | The label is the static word "Admin". | Name the current section, Disputes. |
| F26 | P3 | 4 | Table footer | `AdminDataTable` already pads the footer `px-4 py-3`. The page footer adds another `px-4 py-3`. | Pad once. |
| F27 | P3 | 4 | Drawer inputs | Default `Input` is `rounded-md` and `h-9` inside the `rounded-xl` admin drawer. The note is a single line. | Match the drawer radius. Use a multi-line reason. |
| F28 | P3 | 4 | Root layout fonts | `--font-display` is Fraunces and `--font-sans` is Plus Jakarta Sans. The design context names Host Grotesk and Source Sans 3. This page inherits that on the H1. | Align the loaded families with the design context, sitewide. |
| F29 | P3 | 8, 10 | `AdminPageHeader` description | "Admin-managed dispute queue and timeline." repeats the title. | Replace it with what Needs action contains and what a ruling requires. |
| F30 | P3 | 1 | Document title | The page is a client component and sets no title. The root default is "SnapCos - Premium Costume Rentals". | Set the title to Disputes. |
| F31 | P2 | 7 | Create footer and message row | Neither is a `form`. The buttons are `type="button"`. Enter does not create or send. | Submit from Enter. |

Questions skipped: delegated summary run
