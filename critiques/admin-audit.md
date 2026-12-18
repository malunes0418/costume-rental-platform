⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/admin/audit`
- **Page:** `apps/web/src/app/admin/audit/page.tsx`
- **Layout:** `apps/web/src/app/admin/layout.tsx`. This layout does not render the storefront navbar. Desktop shows the curtain-black sidebar. Below `md`, the sidebar stays closed until the hamburger (`aria-label="Open menu"`), and a 64px bar shows the mark, the word Admin, and the theme toggle.
- **One level out:** `AdminPageHeader`, `AdminDataTable`, `AdminDetailDrawer`, and `Input`.
- **Filter semantics** cited below come from `AdminAuditQueryService` and the `action` / `entityType` literals in `apps/backend/src/services`. Those files are outside the page, and they are the only way to say what a filter string matches without running the app.
- **Not done:** `impeccable detect`, live browser, overlays, screenshots. No `.impeccable/critique/ignore.md` was present. Nothing here is a claimed runtime observation.

Primary job: an admin reconstructing who changed what, on which record, when, and why.

## Design Health Score

**20/40 — Acceptable.** Significant improvements needed before an admin can trust a search and read a change.

Cognitive load checklist: **3 failures — moderate** (address soon). 0–1 would be low; 4+ would be high.

| Check | Result | Evidence in source |
| --- | --- | --- |
| Single focus | Pass | The page body is one ledger: header, three fields, table, drawer. |
| Chunking | Fail | Sidebar `NAV` is 10 peer links with no group (Overview through Settings). |
| Grouping | Pass | Filters share one row. The drawer groups actor with reason, then before, after, and metadata. |
| Visual hierarchy | Pass | Stack is title, filters, table. The title scale is oversized; that is F12, and the order is still clear. |
| One thing at a time | Pass | Scan a row, then one drawer. |
| Minimal choices | Fail | The nav offers 10 destinations. Action and entity filters show zero of the stored values. |
| Working memory | Fail | Exact action and entity strings are not listed. Actor id and entity id are not fields. Filter, page, and open row are not in the URL. |
| Progressive disclosure | Pass | The row is a summary. Reason and snapshots open in the drawer. |

Decision point over 4 items: the sidebar, 10 links. Service literals found for `action` number 19, across 9 `entityType` values, so a flat dropdown would also blow the limit. Group them.

| # | Heuristic | Score | Key issue | Next point |
| --- | --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | Skeletons and, when rows exist, “Page n of m · total”. A failed load becomes the empty ledger (F1). Refetch unmounts that count (F6). | F1, F6 → 3 |
| 2 | Match between system and real world | 2 | Plain labels (Actor, When, Before, After, Reason) with raw codes and JSON values (F2, F9). | F2 → 3 |
| 3 | User control and freedom | 2 | Drawer closes from Escape, the overlay, and Close. The case itself dies with component state (F8). | F8 → 3 |
| 4 | Consistency and standards | 3 | Header, table, drawer, and curtain sidebar match the ops console. Footer padding and input radius drift (F13, F14). | F13 → 4 |
| 5 | Error prevention | 2 | Action and entity are exact, undebounced text fields with no legal values (F4). | F4 → 3 |
| 6 | Recognition rather than recall | 2 | The admin must already know `vendor.approve` and cannot search a person (F3, F5). | F5 → 3 |
| 7 | Flexibility and efficiency | 1 | Primary open-row action has no keyboard path. `actorId`, `entityId`, and any date window are unused (F3, F5). | F3 → 2 |
| 8 | Aesthetic and minimalist design | 3 | Sparse, on the coral / Host Grotesk / `rounded-xl` system. Hero title and 10px meta compete (F12). | F12 → 4 |
| 9 | Error recovery | 1 | Toast “Failed to load audit logs.” Then the empty success copy. No retry (F1). | F1 → 2 |
| 10 | Help and documentation | 2 | One true sentence under the title. No glossary where the admin has to type a code (F4). | F4 → 3 |
| **Total** | | **20/40** | **Acceptable** | |

Band source: 20–27 of 40 is Acceptable. A 4 is excellent. This page’s shell is fine and its reconstruction tools are not.

## Design specificity

**Interchangeable ledger inside a specific shell.**

**LLM assessment.** The chrome is this product. The sidebar is curtain black (`oklch(0.17 0.02 30)`), the eyebrow in the rail is “Ops console”, the active item is coral `bg-primary`, and the page title is Host Grotesk (`font-display`) on `bg-muted/40`. That matches the admin surface in `.impeccable.md`.

The tool on that chrome could ship in any back office. The eyebrow is “Compliance”. The filters are two unlabeled text boxes. The row’s main line is the stored `action` string plus `` `${entity_type} #${entity_id}` ``. The moment of truth is `JSON.stringify` of `before_json` and `after_json` in a `<pre>`. A costume-house ledger would say who hid a look, which house, from which status, to which status, and why, in the words already used elsewhere (approve, reject, flagged, payout). This screen speaks database.

**Deterministic scan.** Skipped. The detect CLI was not run. No issue count, and no claim that the markup is clean.

**Visual overlays.** Skipped. No browser, no injection, no overlay.

## Overall impression

The page is an honest read-only log wearing the right ops chrome, and it stops one step before the job. An admin can see that something named `costume.status_update` happened to `costume #n`, by a named actor, at a browser-local time. They cannot ask “what did this person change?” and they cannot read the answer without diffing two JSON blocks. The dangerous part is a miss: a typo, a partial code, or a failed request all end on “No audit entries / Admin actions will appear here as they happen.” A reconstruction that comes back empty looks like a clean history.

Emotional shape: the opening line (“Append-only record of admin mutations. Read-only.”) is the right reassurance for a ledger. The valley is that empty card. The peak, the drawer, is a data dump. The end, after Close, is the same three-column list, with no “newest first”, no kept case, and no link onward.

## What's working

1. **The page is actually read-only.** The header says “Append-only” and “Read-only.” There is no status form, no reason field for a new write, and the drawer has no action footer. That matches the trust principle: the ledger is not a second editor.

2. **The change, the person, and the reason sit in one drawer.** `AdminDetailDrawer` is the documented inspect surface. Escape calls `onClose`, the overlay is a button named “Close drawer overlay”, and the icon button is named “Close”. Actor, reason, before, after, and metadata are in that panel, so the admin does not cross routes to assemble one event. If name and email are both missing, the cell and the drawer fall back to `#${actor_id}`.

3. **The shell is the ops console, and the list has a real loading state.** Active nav is the coral pill on “Audit”. The table is the shared `rounded-xl` card with an uppercase header. `loading` renders five `Skeleton` rows instead of a blank main. The list query orders `created_at` descending, so the contract for “latest first” exists in `AdminAuditQueryService` even though the page never says it (F16).

## Priority issues

### F1 · P1 — A failed load impersonates an empty ledger

- **What:** `load` on catch calls `toast.error("Failed to load audit logs.")`, then `setRows([])` and `setTotal(0)`. `AdminDataTable` treats `rows.length === 0` as the empty card: title “No audit entries”, description “Admin actions will appear here as they happen.” There is no retry control. The same card is used when a filter matches nothing.
- **Why:** The admin is reconstructing history. An empty success card says the mutation was never recorded. The toast is the only contradiction, and the page copy wins.
- **Fix:** Keep the previous rows on failure. Show the error in the table region, with the same sentence and a Retry button that calls `load`. Use the “will appear as they happen” sentence only when `total === 0` and no search, action, or entity filter is set.

### F2 · P1 — The row and the drawer never say what changed

- **What:** Columns are the raw `action`, `` `${entity_type} #${entity_id}` ``, the actor label, and `fmt(created_at)`. Reason is not a column. The drawer title is `action`. Before and after are `JSON.stringify(drawer.before_json ?? null, null, 2)` and the same for `after_json`, in `text-[11px]` `<pre>` blocks. A null snapshot is the characters `null`.
- **Why:** “Who changed what” needs a from→to in words (status, role, hold). Two JSON trees force a manual diff on every event, including `moderation.report_resolve` and `payout.entry_hold`, whose stored `before` / `after` are small status objects.
- **Fix:** Add a change line on the row: reason if present, otherwise the differing keys rendered as `status: OPEN → HIDDEN`. In the drawer, show that same from→to list first. Keep the raw JSON behind a disclosure labeled “Recorded payload”. Render an explicit “No snapshot” when the value is null.

### F3 · P1 — The entry opens only by clicking the row, and the controls have no names

- **What:** `AdminDataTable` sets `onClick` on `<tr>` plus `cursor-pointer` and `hover:bg-muted/30`. The row has no `tabIndex`, no key handler, and no control named View. The search box and the two filter boxes expose only placeholders. The pager buttons contain `ChevronLeftIcon` and `ChevronRightIcon` and have no `aria-label`. `AdminDetailDrawer` sets `role="dialog"` and `aria-modal="true"`, and its effect only adds an Escape listener and sets `document.body.style.overflow`. It does not move focus into the dialog.
- **Why:** Keyboard and screen-reader admins cannot open the event that holds the diff. The chevrons and the placeholder-only fields give them nothing to land on that says what the control does.
- **Fix:** Give each row a button or link named with the action and entity id. Associate a `<label>` or `aria-label` with search (“Search action, entity type, or reason”), action, and entity type. Name the pager “Previous page” and “Next page”. On open, focus the Close button, trap Tab inside the dialog, and return focus to the row control on close.

### F4 · P1 — Action and entity filters require an exact stored code

- **What:** The placeholders are “Action filter” and “Entity type”. Each `onChange` writes state immediately, with no debounce (`q` is the field that waits 250ms). `AdminAuditQueryService` applies `action` and `entity_type` with equality, while `q` uses `LIKE` on `action`, `entity_type`, and `reason` only. Literals in `apps/backend/src/services` include `vendor.approve`, `vendor.reject`, `costume.status_update`, `costume.bulk_status_update`, `user.role_update`, `reservation.status_update`, `dispute.create`, `dispute.status_update`, `dispute.message_add`, `moderation.report_create`, `moderation.report_resolve`, `moderation.report_dismiss`, `payout.create`, `payout.mark_paid`, `payout.mark_failed`, `payout.sync_entries`, `payout.entry_hold`, `payout.entry_release`, and `settings.update`. Entity literals include `costume`, `user`, `vendor`, `reservation`, `dispute`, `content_report`, `platform_settings`, `vendor_payout`, and `vendor_earning_entry`. None of these are shown in the form. A miss hits the F1 empty card.
- **Why:** Typing “approve”, “vendor”, or “payout hold” into the action box is an exact miss. Each intermediate keystroke is its own exact query. The admin cannot see the vocabulary until a row is already on screen.
- **Fix:** Replace both inputs with grouped selects (Costume, Vendor, Payout, Moderation, Dispute, Settings), built from those literals, plus an All option. Debounce them the way search is debounced. Until the select exists, stop using the unfiltered empty sentence whenever either field is non-empty, and say that the action and entity type must match the stored code exactly.

### F5 · P1 — The admin cannot start from a person, a record id, or a date

- **What:** `adminListAuditLogs` accepts `actorId` and `entityId`. The page never passes them. The `q` predicate does not include actor `name` or `email`. There is no date field. The actor cell is plain text, so the visible name cannot become the filter.
- **Why:** The reconstruction question usually starts from a person or a listing id, not from `costume.status_update`. The name on the row is a dead end.
- **Fix:** Extend search to actor name and email, or add an actor field that sets `actorId` when the admin picks a person. Pass `entityId` from a numeric field. Add a from/to date. Let the actor cell and the entity id apply those filters.

## Persona red flags

Personas for this ops screen: the reconstructing admin (the job of this route), Alex (impatient power user), and Sam (keyboard and screen reader). `.impeccable.md` Users are boutique vendors, so no vendor persona was walked through this ledger. Casey was not used; the shell is an admin console with a desktop sidebar.

Primary action walked: find who changed a particular record, and read the from→to.

### Reconstructing admin

- Search will not find the actor. The placeholder lists action, entity, and reason, which matches the `LIKE` fields, and it leaves out the person.
- “Action filter” and “Entity type” demand codes such as `vendor.approve` and `content_report`, and they fire on every character.
- A miss and a transport failure both show “Admin actions will appear here as they happen.”
- The row can show `payout.mark_paid` and `vendor_payout #4` with no reason and no status delta. The reason and the delta are behind a click, and the delta is two JSON blocks.
- `fmt` is `new Date(d).toLocaleString()` with no `timeZone` and no zone label. “When” is whatever that call returns in the browser, including the em dash when `created_at` is absent.
- Leaving or refreshing drops `q`, both filters, `page`, and the open drawer, because they are `useState` only.

### Alex

- No keyboard path for the primary action. No shortcut to focus search. Page size is the constant `20`. Movement is one chevron step.
- `actorId` and `entityId` are already on the client function and unused. Date is absent.
- Action and entity are exact and undebounced, so a fast typist issues a request per character, each of which can only succeed on a full code.
- Escape closes the drawer. That is the one accelerator, and it applies after the row is already open.

### Sam

- The row click is pointer-only. Tab can reach the three inputs, the chevrons, and, once open, the overlay and Close, because those are real buttons. Tab cannot open the row.
- The three fields have no label. The chevrons have no accessible name. The dialog does not take focus when it opens.
- Status is not encoded by color alone on this page. The 10px uppercase drawer labels and 11px timestamps are the readability strain. Contrast was not measured; the browser was not opened.
- The mobile menu button has an accessible name. The pager does not. Chevron padding is `p-1.5` on a `size-3.5` icon, a small target on the mobile shell this layout does include.

## All findings

20 findings. Uncapped.

| ID | P | H | Where | What | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | P1 | 9 | `page.tsx` catch; `AdminDataTable` empty branch | Failed fetch toasts “Failed to load audit logs.”, clears `rows` and `total`, then the empty card says entries will appear as they happen. No retry. | Keep prior rows, show the error in the table region, add Retry, and reserve the empty sentence for a true zero with no filters. |
| F2 | P1 | 2 | Row cells; drawer `<pre>` blocks | What changed is raw `action` plus two `JSON.stringify` dumps. Reason is not on the row. Null snapshots render as `null`. | From→to line on the row and at the top of the drawer. Disclosure for the raw payload. “No snapshot” for null. |
| F3 | P1 | 6 | `AdminDataTable` row; filter `Input`s; pager buttons; `AdminDetailDrawer` effect | Row is click-only. Filters are placeholder-only. Chevrons have no accessible name. Dialog does not move focus. | Named row control, labels, “Previous page” / “Next page”, focus trap, restore focus. |
| F4 | P1 | 5 | Action and entity inputs; `AdminAuditQueryService` equality | Exact match, no debounce, no list of the 19 action literals or 9 entity literals found in services. A miss uses the F1 empty card. | Grouped selects plus All. Debounce. Copy that states an exact code is required until the selects exist. |
| F5 | P1 | 6 | `adminListAuditLogs` params vs. the query object the page sends | `actorId` and `entityId` are never sent. `q` does not match actor name or email. No date range. Actor text cannot be clicked to filter. | Search people, add actor, entity id, and from/to, and let the row apply them. |
| F6 | P2 | 1 | `setLoading(true)`; `AdminDataTable` loading return | Every refetch replaces the table with five skeletons and unmounts the “Page n of m · total” footer. | Keep the footer and dim the existing rows, or render the count above the skeletons. |
| F7 | P2 | 1 | `load` callback | No `AbortSignal` and no request sequence. Whichever call settles last runs `setRows` / `setTotal`. Out-of-order replacement is possible in the code and was not observed in a browser. | Ignore stale responses, or abort the previous request. |
| F8 | P2 | 3 | `useState` for `q`, `action`, `entityType`, `page`, `drawer` | Refresh, share, and the back button drop the case. The open entry is not in the URL. | Persist filters, page, and entry id in the query string. |
| F9 | P2 | 2 | `fmt` | `toLocaleString()` with no `timeZone` and no zone label. Missing `created_at` becomes an em dash. | Format with an explicit zone abbreviation the ops team agrees on, and show that zone in the “When” header. |
| F10 | P2 | 7 | Entity line in the row and the drawer description | `entity_type` and `entity_id` are text. The admin has to remember the id and find Inventory, Vendors, Users, Reservations, Disputes, Payouts, Moderation, or Settings. | Link known types to those admin routes. Leave types with no route as text. |
| F11 | P3 | 2 | `AdminPageHeader` eyebrow prop | Eyebrow is “Compliance”. The rail says “Ops console”, and the overview pattern is “Housekeeping”. | Use an ops eyebrow such as `LEDGER`, and keep the title “Audit log”. |
| F12 | P3 | 8 | `AdminPageHeader` title classes; row and drawer meta | Title is `text-4xl md:text-5xl`. Row time and entity are `text-[11px]`. Drawer field labels are `text-[10px]`. | Drop this page’s title one step from the marketing hero scale. Set row meta at 12px or larger. |
| F13 | P3 | 4 | Page footer node inside `AdminDataTable` footer wrapper | The page footer has `px-4 py-3`, and the table wraps `footer` in another `px-4 py-3`. | Remove the padding from one of the two. |
| F14 | P3 | 4 | `Input` vs. admin cards | Inputs are `rounded-md`. The table, drawer close, and sidebar items are `rounded-xl`. | Use `rounded-xl` on these three fields so they match the ops cards. |
| F15 | P3 | 7 | `pageSize` constant `20`; chevron `p-1.5` | Page length cannot change. Movement is one page per click. The chevron target is the small icon button. | Add a page-size control and a page field. Enlarge the pager to at least 44px. |
| F16 | P3 | 1 | Table header vs. `order: [["created_at", "DESC"]]` | The service returns newest first. The page never says that. | Label the time column “Newest first”. |
| F17 | P3 | 6 | `NAV` in `admin/layout.tsx` | Ten peer links, no chunking. Audit correctly has no queue badge. | Group the rail into Queues, Ledger, and Settings. Keep the curtain-black chrome. |
| F18 | P3 | 3 | Filter row | Clearing the case means deleting three fields by hand. There is no clear control. Page does reset to 1 when the debounced query, action, or entity type changes. | One “Clear filters” control that empties all three and sets page to 1. |
| F19 | P3 | 8 | `AdminDataTable` empty branch as used here | The empty state is a centered `py-20` display heading (`text-2xl`). | Use a compact ledger empty state, and put the recovery action in it (clear filters or retry). |
| F20 | P3 | 2 | Drawer actor/reason grid | Actor and reason sit in `grid-cols-2` with no collapse. A long reason shares a half column with the actor. | Stack actor and reason full width, and let reason wrap. |

## Questions skipped: delegated summary run.
