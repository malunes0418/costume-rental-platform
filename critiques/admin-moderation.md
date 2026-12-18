⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/admin/moderation`
- Page: `apps/web/src/app/admin/moderation/page.tsx`
- Layout: `apps/web/src/app/admin/layout.tsx` (public navbar is not rendered here; `ConditionalNavbar` returns null when the path starts with `/admin`)
- Components one level down: `AdminPageHeader`, `AdminDataTable`, `AdminDetailDrawer`, `ListingPhoto`
- Also read so the critique would not invent payloads or button effects: `apps/web/src/lib/admin.ts`, `ModerationService.getQueue` / `createReport` / `resolveReport`, `AdminService.listInventory` / `updateCostumeStatus`, `Costume` status field, root font setup in `apps/web/src/app/layout.tsx`, and `.impeccable.md`
- Not run: Impeccable detect CLI, dev server, browser, screenshots. No claim below is from a live session. Storefront filtering of `HIDDEN` versus `is_active` was not traced.

Job under review: an admin clearing flagged listings and open content reports, with a reason that matches the action.

## Design Health Score

**43 / 100** (heuristic total **17 / 40**). Each of Nielsen’s 10 heuristics is scored 0–4 from the rubric. The health score is that total divided by 40. The rubric file points at `critique.md` for official bands; that file is not in this repo’s skill checkout, so the number is the heuristic ratio only. 43 means the shell communicates status often enough to use, and the trust decision itself is under-specified.

| # | Heuristic | Score | Why this score |
|---|-----------|------:|----------------|
| 1 | Visibility of system status | 2 | Skeletons, active tab, pager totals, and toasts exist. A failed load clears the lists and renders the empty-queue title. Success toasts say the report was resolved and do not say whether a listing changed. While a request is in flight the buttons only drop to `disabled:opacity-50`. |
| 2 | Match between system and the real world | 2 | Eyebrow “Trust & safety” matches the job. The work then speaks in raw enums, `COSTUME #id`, “Resolve + clear”, and a JSON `<pre>`. |
| 3 | User control and freedom | 2 | Escape, overlay, and Close dismiss a drawer. There is no undo after hide, activate, resolve, or dismiss. Closing a drawer does not clear the note. |
| 4 | Consistency and standards | 2 | The page uses the shared admin header, table, and drawer. Coral means “Activate” on flagged listings and “Resolve + hide” on reports. Page buttons skip the shared `Button` focus ring. |
| 5 | Error prevention | 1 | Hide, activate, resolve, and dismiss have no confirm step. The note is optional. “Resolve + hide” and “Resolve + clear” are offered for every target type. |
| 6 | Recognition rather than recall | 2 | The row opens a drawer, so the actions are visible. The reason a listing is flagged is not on the costume record or this screen. Filing a report asks the admin to recall a numeric id. |
| 7 | Flexibility and efficiency | 1 | Search is debounced and the page size is fixed at 20. The table’s selection API is unused. Rows have no keyboard activation. There is no bulk resolve. |
| 8 | Aesthetic and minimalist design | 2 | The page is sparse. The loudest element is a `text-4xl` / `md:text-5xl` title. The decision is set in 9px and 10px uppercase. Stock and a JSON dump sit in the evidence area. |
| 9 | Recognize, diagnose, and recover from errors | 2 | Action failures toast `e.message` and leave the drawer open. Load failure toasts once, then the empty state replaces the queue, with no retry control. Create validation uses one toast for a bad id and a missing reason. |
| 10 | Help and documentation | 1 | The only guidance is the header line “Flagged listings and open content reports.” The three report outcomes are not defined on the screen. |

### Cognitive load

**High.** 5 of 8 checklist items fail.

| Check | Result | Evidence |
| --- | --- | --- |
| Single focus | Fail | The persistent coral action is “New report”. Clearing the queue is a row click into a drawer. Two queues share one search box. |
| Chunking | Pass | Two tabs, three table columns, and two or three drawer actions. |
| Grouping | Pass | Header, tab/search row, table, and drawer footer are separate regions. |
| Visual hierarchy | Fail | Display title and “New report” outrank the reason, the target, and the queue total. |
| One thing at a time | Fail | “Resolve + hide” and “Resolve + clear” each close the report and send a costume status in one click. |
| Minimal choices | Pass | Two tabs. At most three outcomes in the drawer. The sidebar is a separate problem (10 destinations). |
| Working memory | Fail | Flagged rows have no flag note. Report targets are an id plus JSON. One `reason` string is reused across drawers and survives close. |
| Progressive disclosure | Fail | The detail layer is a status row, stock or a paragraph, and `JSON.stringify(target)` with the actions already exposed. |

## Design specificity

**Partial.** The chrome matches the admin ops brief in `.impeccable.md`: curtain-black sidebar that does not invert in `.dark`, “Ops console”, coral active pill, amber count badges, `AdminPageHeader`, `rounded-xl` surfaces, `bg-muted/40` main, uppercase tracking on nav and buttons.

The decision surface does not. It is a generic ops table: enum chips, a stock column, a numeric target id, and a JSON block. It does not use `AdminKpiStrip` or `AdminQueueBanner`. It does not show a reason before a visibility change.

Typography does not match the written brief. `.impeccable.md` names Host Grotesk and Source Sans 3. `apps/web/src/app/layout.tsx` loads Fraunces as `--font-display` and Plus Jakarta Sans as `--font-sans`. This page’s title uses `font-display`, so the moderation heading is Fraunces.

## Overall impression

The screen is a real queue with two tabs, search, paging, and a drawer, inside the correct dark ops shell. An admin can open a row and press a button. They cannot see, on this page, why a flagged listing is here, and the report buttons promise a listing change the resolver only applies to costume targets. Trust work is present as chrome and absent as evidence.

## What's working

1. **The shell is the ops console the brief describes.** Public navbar is omitted on `/admin`. The sidebar stays curtain black, the active item is the coral pill, and the main column is `bg-muted/40`. The page header uses the shared eyebrow / display-title / description pattern, with eyebrow “Trust & safety”.
2. **Reports lead with the reason.** The first column is `item.reason`, then `target_type` and `target_id`, then status, then the reporter’s name or email. The drawer title repeats the reason. That is the right primary fact for a report.
3. **The drawer has exits, and a failed write stays put.** `AdminDetailDrawer` closes on Escape, overlay click, and the button named “Close”. `updateCostume` and `resolveReport` clear the note and close the drawer only after a successful response. A thrown error toasts and leaves the open record in place.

## Priority issues

### F1 — P0 — Report actions name a listing change they do not always perform

**What.** For every open report the drawer footer shows “Resolve + hide”, “Resolve + clear”, and “Dismiss”. The first sends `status: "RESOLVED"` and `costume_status: "HIDDEN"`. The second sends `RESOLVED` and `costume_status: "ACTIVE"`. Dismiss sends `DISMISSED` and no costume status. `ModerationService.resolveReport` applies `costume_status` only when `report.target_type === "COSTUME"`. User, review, and other reports still show both listing buttons. The success toast is “Report resolved” or “Report dismissed” in every case.

**Why.** An admin clearing a user or review report can believe they hid or republished a listing. The screen gives the same confirmation either way. “Clear” does not say the costume status becomes `ACTIVE`. “Dismiss” does not say the listing is left untouched. Hide and clear are one click, with no statement of the target’s name.

**Fix.** Branch the footer on `target_type`. For a costume, label the outcomes with the listing name: “Hide this listing and close the report”, “Keep this listing live and close the report”, “Dismiss the report and leave the listing as it is”. For any other target, offer only resolve and dismiss, and say that no listing status will change. Make the toast name the target and the status that was written. Require the resolution note before a visibility change.

### F2 — P0 — A flagged listing can be activated or hidden with no reason on screen

**What.** The flagged tab is forced to `status: "FLAGGED"` in `ModerationService.getQueue`. Rows render photo, name, vendor business name or name, a status chip, and stock. The drawer adds the photo again, the same status, stock, and `description`, or the sentence “No description.” `Costume` stores `status` and has no reason column. This page does not read audit logs. The note field’s placeholder is “Reason (optional)”, and `updateCostume` sends `reason || undefined`. `AdminService.updateCostumeStatus` records that optional reason and does not require one. `is_active` is set to true only when the new status is `ACTIVE`; a hide leaves `is_active` as it already was. This critique did not trace which flag the catalog reads.

**Why.** The admin’s primary flagged-queue decision is “put this back on the floor” or “hide it”, and the screen shows inventory facts (stock, description) instead of why it was flagged. The optional note means the audit row can be stored blank. The word “Hide” does not state the renter-facing result.

**Fix.** Put the flag note, who flagged it, and when, in the row and at the top of the drawer. If that note lives only on an audit entry, load it here. Require a reason before Activate or Hide, and show the listing name inside the button. State the catalog consequence in the button label once the catalog rule is confirmed. Drop stock from this queue unless stock is part of the policy.

### F3 — P1 — The report target is an id to remember and a JSON block to parse

**What.** Report rows show `TARGET_TYPE #id`. The service does attach a structured `target`: for a costume, `id`, `name`, `status`, and vendor name, email, and business name; for a user, `id`, `name`, `email`, `role`, and `vendor_status`. Review and other targets stay `null`. The drawer prints that object with `JSON.stringify` inside a `<pre>`, or nothing when `target` is missing. “New report” asks for a type select, a free-text “Target id” (“e.g. 42”), a one-line reason (“Policy violation”), and a one-line details field. The client checks that `Number(target_id)` is truthy and that the reason is non-empty, then toasts “Target id and reason are required.” The server looks up costume and user ids only. Review and other ids are stored without an existence check.

**Why.** The structured costume and user fields needed to recognize the target are already on the response, and the drawer throws them away as JSON. Filing a report depends on the admin remembering an id. A review or other id cannot be checked from this form, and the form still offers those types as equals.

**Fix.** Render a target card: name, type, status, vendor or email. For review and other, say that no target record was loaded. Replace the id input with a search that selects a costume or user and shows that card before create. Keep review and other out of the form until a lookup exists. Use a textarea for details.

### F4 — P1 — The note is shared, optional, and easy to carry onto the next decision

**What.** Flagged and report drawers bind the same `reason` state. It is cleared only after a successful status update or resolve. `onClose` only clears `drawerCostume` or `drawerReport`. “New report” sets `showCreate` and does not close an open detail drawer. All three drawers use `z-[120]`; a later one paints over an earlier one. There is no confirm step on hide, activate, resolve, or dismiss.

**Why.** A note typed for one listing can still be in the field when the next report opens. Two drawers can be open at once, so it is unclear which record the note belongs to. The admin can close a trust action without meaning the sentence that will be stored, or with a sentence left over from the previous row.

**Fix.** Give each drawer its own note, and reset it on close. Allow one drawer at a time. Before a visibility change, confirm with the target name and the note that will be stored.

### F5 — P1 — The queue row and the pager are pointer-first

**What.** `AdminDataTable` puts `onClick` on `<tr>` and sets `cursor-pointer`. The row is not focusable, has no keyboard handler, and has no role that exposes “open details”. Pager controls are icon-only `ChevronLeftIcon` / `ChevronRightIcon` buttons with `p-1.5` and no accessible name. The search field is a placeholder with no `<label>`. Tabs are buttons with no `aria-selected` or tablist semantics. `AdminDetailDrawer` sets `role="dialog"` and `aria-modal="true"`, and it does not set `aria-labelledby`, move focus into the dialog, trap focus, or mark the page `inert`. Table thumbnails use `alt=""`. The page’s action buttons are raw `<button>` elements and do not use the shared `Button` `focus-visible` ring. This pass did not render focus rings, so user-agent outlines were not observed.

**Why.** Clearing the queue is “open the row, then act”. A keyboard-only admin has no key that opens the row. The pager is an unlabeled control. Once a dialog is open, focus is not moved to it in source, so the modal flag is not backed by a focus move. The photo is the costume evidence, and the table marks it as decorative.

**Fix.** Activate the row on Enter and Space from a focusable row, or put a named “Review” control in the row. Name the pager buttons. Label the search. Move focus to the drawer heading on open, trap it, and return it to the row on close. Set the thumbnail alt to the listing name. Use the shared button styles so the focus ring matches the rest of the app.

## Persona red flags

Persona: the ops admin clearing the moderation queue (design context: curtain-black ops console, queues before metrics, trust and visibility rules that read clearly).

- **False close.** “Resolve + hide” and “Resolve + clear” stay on screen for user, review, and other reports, and the toast still says the report was resolved. The admin can mark the queue down while believing a listing was hidden or restored.
- **Empty evidence on flagged rows.** The row offers stock and a status chip. There is no flag note, no date, and no actor. Activate and Hide are still one click, and the note can be left blank.
- **The wrong note sticks.** The same `reason` string survives closing the drawer. The next report can be resolved with the previous listing’s sentence.
- **A cleared queue that is actually a failed load.** The catch path toasts “Failed to load moderation queue.” and then sets both lists and `total` to empty. The table then shows “No flagged listings” / “Flagged costumes will appear here.” or “No open reports”. A failed refresh looks like the work is done.
- **No batch path.** Reports are one drawer at a time. `AdminDataTable` supports selection, and this page does not use it. A long open queue is serial clicking.
- **Keyboard stop at the row.** The row click is pointer-only, and the pager icons have no names. The dialog does not take focus in source.
- **After the click, the decision leaves the page.** The reports request always sends `status: "OPEN"`. A resolved row drops out of the list. `created_at`, `resolution_note`, and `resolver` exist on `AdminContentReport` and are not shown. This page has no link to `/admin/audit`.
- **The badge disappears on arrival.** The sidebar sums `openReports` and `flaggedCostumes` into the Moderation badge, then hides that badge when the route is active. The page shows only the current tab’s `total` in the footer.

## All findings

| ID | Severity | Area | What | Where |
|----|----------|------|------|--------|
| F1 | P0 | Error prevention, status | “Resolve + hide” and “Resolve + clear” always send `costume_status`. The service writes that status only for `COSTUME` targets. The toast does not mention a listing. | `page.tsx` report drawer footer; `ModerationService.resolveReport` |
| F2 | P0 | Recognition, trust | Flagged rows and the drawer show photo, name, vendor, status, stock, and description. No flag reason, actor, or time. The costume model has no reason field, and this page does not load audit. The note is optional. Hide leaves `is_active` unchanged in `updateCostumeStatus`; catalog use of that flag was not traced. | `page.tsx` flagged columns and costume drawer; `Costume`; `AdminService.updateCostumeStatus` |
| F3 | P1 | Recognition | Structured `target` for costumes and users is rendered with `JSON.stringify`. Review and other targets are null, and the create form still accepts those types with a raw id and no preview. Details is a single-line `Input`. | `page.tsx` report drawer and create drawer; `ModerationService.getQueue` / `createReport` |
| F4 | P1 | Error prevention, control | One `reason` state is shared, cleared only on success, and not cleared on close. “New report” can open a second drawer over an open detail drawer. No confirm on hide, activate, resolve, or dismiss. | `page.tsx` `reason`, `showCreate`, drawer `onClose` |
| F5 | P1 | Accessibility | Data rows are click-only. Pager buttons are unnamed icons at `p-1.5`. Search has no label. Tabs have no tab semantics. The drawer does not move or trap focus and has no `aria-labelledby`. Table images use `alt=""`. Action buttons omit the shared focus ring classes. | `AdminDataTable`; `page.tsx` pager, search, tabs; `AdminDetailDrawer`; `ListingPhoto` |
| F6 | P2 | Error recovery | Load failure empties `flagged`, `reports`, and `total`, then the empty-state titles render (“No flagged listings”, “No open reports”) with no retry. | `page.tsx` `load` catch; `AdminDataTable` empty branch |
| F7 | P2 | Recognition, status | Reports are requested with `status: "OPEN"` only. Age, resolution note, and resolver are on the report type and are not columns. The page does not link to audit. The in-page total is the current tab only. The sidebar badge is hidden while Moderation is active. | `page.tsx` `adminGetModerationQueue`; `admin/layout.tsx` `NavBadge` |
| F8 | P2 | Efficiency | No bulk action. `AdminDataTable` selection props are unused. Page size is fixed at 20. Queue clearing is one drawer at a time. | `page.tsx`; `AdminDataTable` |
| F9 | P2 | Hierarchy, writing | The coral page action is “New report”, set in 10px uppercase. The title is `text-4xl` / `md:text-5xl`. Queue clearing has no page-level primary action. | `page.tsx` header; `AdminPageHeader` |
| F10 | P3 | Visual language | `StatusChip` prints the raw enum at `text-[9px]` uppercase. `ACTIVE` and `RESOLVED` share emerald; `FLAGGED` and `OPEN` share amber; `DISMISSED` and `DRAFT` share muted; `HIDDEN` and any other value use `text-destructive`. | `page.tsx` `StatusChip` |
| F11 | P3 | Craft | The page footer already has `px-4 py-3`, and `AdminDataTable` wraps `footer` in another `px-4 py-3`. Pager targets are icon buttons at `p-1.5`. | `page.tsx` both footers; `AdminDataTable` |
| F12 | P3 | Specificity | The brief names Host Grotesk and Source Sans 3. The app loads Fraunces (`--font-display`) and Plus Jakarta Sans (`--font-sans`). This title uses `font-display`. | `.impeccable.md`; `apps/web/src/app/layout.tsx` |
| F13 | P3 | Recognition | Search has no label. `q` is kept when the tab changes. Placeholder text does not say that flagged search matches name, category, and theme, or that report search matches reason and details. | `page.tsx` search; `AdminService.listInventory`; `ModerationService.getQueue` |
| F14 | P3 | Minimalism | Stock is a flagged-queue column and a drawer row. It does not state a policy outcome. Category, price, size, and timestamps are on `AdminInventoryItem` and are not rendered. | `page.tsx` flagged columns and costume drawer |
| F15 | P3 | Navigation | Sidebar lists 10 uppercase destinations. The combined moderation count is hidden on the active item, and the page header does not replace it with flagged and open-report counts. | `admin/layout.tsx` |
| F16 | P3 | Motion | The drawer uses `animate-in slide-in-from-right duration-200`. `AdminDetailDrawer` has no `prefers-reduced-motion` override. Global reduced-motion rules in `globals.css` do not target this animation. Motion was not observed in a browser. | `AdminDetailDrawer` |
| F17 | P3 | Status | `actioning` disables the footer buttons and does not change their labels. | `page.tsx` `updateCostume`, `resolveReport`, `createReport` |

## Questions skipped

Delegated summary run. Detect CLI and live browser were skipped. No follow-up questions.
