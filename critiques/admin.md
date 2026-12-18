⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

# Admin overview critique — `/admin`

## Target

- Route: `/admin` (Housekeeping overview)
- Page: `apps/web/src/app/admin/page.tsx`
- Layout: `apps/web/src/app/admin/layout.tsx`
- Shared pieces used on this route: `AdminPageHeader`, `AdminQueueBanner`, `AdminKpiStrip`, `AdminDataTable`
- Context: `.impeccable.md` Admin Surface Patterns. Navbar is omitted on purpose (`ConditionalNavbar` returns null when the path starts with `/admin`). The messenger dock returns null for `ADMIN`. The sidebar is always curtain black (`oklch(0.17 0.02 30)`, eyebrow “Ops console”) and does not follow `.dark`. That chrome is intentional.
- Evidence: source only. No detector scan, no dev server, no browser. Nothing below is a clicked session, a measured contrast ratio, or a claim about runtime data.

Locked copy is present in source. The eyebrow is `Platform` with `uppercase` tracking (reads PLATFORM). The title is `Housekeeping`. The line is `Queues first. Metrics second.` The banner CTA is `Open vendor queue`.

## Design Health Score

**20/40 — Acceptable.** Significant improvements needed before a shift start feels reliable. Band is 20–27 (50%+). No heuristic is N/A. A 4 would mean genuinely excellent.

| # | Heuristic | Score | Key issue | Next point |
|---|-----------|------:|-----------|------------|
| 1 | Visibility of system status | 2 | Partial failure looks like an empty queue; loading has no heading | F3, F8 → 3 |
| 2 | Match between system and real world | 3 | “Open drawer”, and “this week” vs “last 7 days” | F4, F6 → 4 |
| 3 | User control and freedom | 3 | Desktop logout and nav are clear; the mobile sheet has no Escape path in source | F13 → 4 |
| 4 | Consistency and standards | 2 | Moderation count, mark asset, and type faces disagree with the surface they sit on | F7, F9, F16 → 3 |
| 5 | Error prevention | 2 | Empty-state copy is also the failure copy | F3 → 3 |
| 6 | Recognition rather than recall | 2 | Reports and disputes are not on the canvas; KPI tiles are not controls | F1, F2 → 3 |
| 7 | Flexibility and efficiency | 1 | Review and View all share one URL; no per-house target | F5, F2 → 2 |
| 8 | Aesthetic and minimalist design | 2 | KPI numerals outrank the queue band and repeat it | F10, F6 → 3 |
| 9 | Error recovery | 1 | Overview failure has no retry; caught list errors never say they failed | F3, F8 → 2 |
| 10 | Help and documentation | 2 | Empty lines teach; nothing explains the queues that are missing | F1 → 3 |
| **Total** | | **20/40** | **Acceptable** | |

Cognitive load is high (5 checklist failures). The body groups into a band, a 4-up strip, and a 2/3 + 1/3 grid, and the flagged preview is capped at 4. These fail:

- Single focus. The primary job (which queue needs a person) competes with a second copy of the vendor count, a chart, and ten nav destinations.
- Visual hierarchy. The banner is first in the DOM, then the KPI values at `text-4xl` outshout the banner title at `text-xl`.
- One thing at a time. Queue, metric, application table, flagged list, and week chart are one screen.
- Minimal choices. The rail is 10 links with no groups (working-memory limit is 4; 8+ is overloaded).
- Working memory. Reports and disputes exist only as sidebar badges, and the moderation badge is a sum of two queues.

Grouping on the canvas passes. Chunking of the KPI row passes (4). Progressive disclosure passes for flagged looks and fails for the vendor table, which renders the full pending array.

## Design specificity

**Partly authored.** The ops shell and the locked Housekeeping language belong to this product. The metric row, the initials list, and the 7-bar chart could move to another admin tool without a rewrite.

The specific parts are real. Curtain-black rail, coral active pill, amber count badges, coral filled CTA, amber “Action required” band, `rounded-xl` cards, and the words House, looks, and identity review match Admin Surface Patterns. The page also leaves `recentActivity`, `statusBreakdown`, `quotedValueLast7Days`, `totalUsers`, and `totalReservations` off the canvas. That restraint fits “metrics second.”

The interchangeable parts are the four equal KPI tiles (icon, tracked label, giant number, 10px subline) and the tiny bar chart. Admin Surface Patterns specify `AdminKpiStrip`, and the project’s aesthetic direction also says to avoid flat admin-card grids. This overview follows the strip pattern, so the grid is allowed chrome, and it is still the piece that feels category-generic.

Typography is bound to the wrong faces for the written brand. `.impeccable.md` specifies Host Grotesk for display and Source Sans 3 for UI. `apps/web/src/app/layout.tsx` loads Fraunces as `--font-display` and Plus Jakarta Sans as `--font-sans`. `Housekeeping`, the banner title, section titles, and KPI numerals use `font-display`. Those two loaded families are also the generic pair this design system treats as a reflex default.

Deterministic scan: skipped, as this run required. Visual overlays: skipped. No overlay was injected, and none is claimed.

## Overall impression

The page knows its job and then splits it. A shift should open on the queues that need a person, with one coral next step. The source does that for vendor applications only: locked header, amber band, `Open vendor queue`, then metrics. The emotional peak is that band, when `pendingVendors` is greater than zero.

The valley is every other queue. Flagged looks are a tile plus a four-row list. Payouts are a tile. Open reports and open disputes never appear in the body. When the vendor count is zero, `AdminQueueBanner` returns null, and the only filled coral button leaves with it. The screen then leads with giant numbers. The chart at the end (“Reservations this week”) is a soft close that does not confirm the shift is covered.

The single biggest opportunity is to make the band the index of every non-zero queue, and to stop painting a failed fetch as an empty queue.

## What's working

1. **Locked hierarchy is actually in the component tree.** `AdminPageHeader` renders Platform / Housekeeping / `Queues first. Metrics second.` The amber `AdminQueueBanner` sits above `AdminKpiStrip`, and its button is the only `bg-primary` CTA, labeled `Open vendor queue`. Pluralization is handled (`application` / `applications`). The slogan is an instruction, not a second headline.
2. **The ops shell is distinct from the storefront.** The rail stays curtain black with light ink, “Ops console”, a coral active state, and amber badges. The storefront navbar is not mounted. Admins do not get the messenger dock. Logout is a labeled control, and the theme switch has a real accessible name.
3. **Empty copy and unused payload.** A genuinely empty vendor table says “No pending applications” and “Vendor identity reviews will show up here.” An empty flagged list says “No flagged looks right now.” The overview API’s activity feed, status breakdown, and quoted-value series are not dumped under the fold.

## Priority issues

### F1 · P1 — The shift index is the vendor queue alone

- **What:** The banner is built only from `queues.pendingVendors`. `openReports` and `openDisputes` are on `AdminOverviewResponse` and on sidebar badges, and this page never renders them. `AdminQueueBanner` returns null when `count` is 0 and there are no children, so the locked CTA unmounts whenever identity review is clear.
- **Why:** An admin opening the console to see what needs a person can miss reports and disputes, or land on a page with no primary action while other badges are non-zero. “Queues first” becomes “vendor queue first, and only if it is non-zero.”
- **Fix:** Drive the band from every queue count. Show one row per non-zero queue, each with its own text link (vendors, moderation for flagged and reports, disputes, payouts). When all are zero, keep a quiet “Queues are clear” line and a text link `Open vendor queue` so the CTA still has a home. Do not change the locked header line.

### F3 · P1 — A failed list fetch uses the empty-state sentence

- **What:** `adminListPendingVendors().catch(() => [])` and `adminGetModerationQueue(...).catch(() => null)` collapse errors into empty arrays. The table then says “No pending applications.” The flagged card says “No flagged looks right now.” Those strings also run when the overview request succeeded, so the banner and KPI can show a positive count beside a list that says nothing is waiting. The layout’s own `adminGetOverview` catch sets badges to `{}` without touching the canvas. The overview `catch` is a different path: it clears the page to “Unable to load platform overview.” with no retry.
- **Why:** The dangerous reading at the start of a shift is “nothing to review” when the request failed. Support-level confusion, and it can skip real identity or moderation work.
- **Fix:** Keep the error distinct from empty. If the vendor or moderation request fails, render a short failure line and a retry on that region, and leave the overview counts in place. If overview itself fails, keep the Housekeeping heading and add a retry. Do not reuse the empty copy for either case.

### F2 · P1 — The KPI tiles look like actions and are static

- **What:** `AdminKpiStrip` renders a `div` per item. This page passes Pending vendors (coral), Flagged looks (amber), Live reservations, and Pending payouts. None of the four is a link. Coral and amber are the action colors used by the banner and the nav badges.
- **Why:** After the banner, these are the next things the eye hits. A shift admin will try to open flagged looks or payouts from the number. The click does nothing, so the path is “scan the rail and remember which label matches.”
- **Fix:** Make each tile a link: vendors, moderation, reservations, payouts. Put the destination in the accessible name (`Flagged looks, 4, open moderation`). Keep one filled coral button in the band so the tiles stay secondary.

### F10 · P2 — Metrics visually outrank the queue, then repeat it

- **What:** DOM order matches the slogan. Scale does not. The banner title is `text-xl`. Each KPI value is `font-display text-4xl`. The first tile, “Pending vendors”, repeats `queues.pendingVendors`, which the banner title already states. Three of the four tiles are queues (vendors, flagged, payouts). The live-reservation tile is the only metric in the strip.
- **Why:** “Queues first. Metrics second.” is contradicted by the loudest glyphs on the body. The vendor count is read twice before the application table shows the actual houses.
- **Fix:** Keep the locked line. Let the band carry the queue counts at the larger size, and make the strip the metric row: active reservations, and any other true KPI already on the payload (`totalReservations` is available and unused). If a queue must stay in the strip, link it and drop the duplicate from the band title so the number appears once.

### F4 · P2 — “Needs attention” does not open the listing

- **What:** Flagged rows are not links. The header link reads `Open drawer` and points at `/admin/moderation` with no id. That page keeps `drawerCostume` and `drawerReport` null until a later click, and it does not read a search param. The overview also requests `pageSize: 4` and slices to 4, with no remainder line. The KPI can say 12 while the list shows 4.
- **Why:** The label names a drawer this click does not open. The admin leaves the named look behind and re-finds it on the next screen. The cap hides how much of the queue is still unseen.
- **Fix:** Link each row to moderation with that costume id, and open the existing detail drawer for it. Rename the header link to `Open moderation`. When `queues.flaggedCostumes` is greater than the rows shown, add “N more”.

## Persona red flags for an admin starting a shift

Primary action: see which queues need a person, then open the first one. Rubric personas for a dashboard are Alex (impatient power user) and Sam (keyboard and screen reader). `.impeccable.md` Users describes vendors, not a separate admin archetype, so no extra persona is invented. Neither walk was executed in a browser.

### Alex — impatient power user

- If `pendingVendors` is greater than zero, the coral `Open vendor queue` is one click. If it is zero, that control is gone and Alex is left with ten ungrouped rail links (F1).
- The four big numbers do not navigate. The click Alex will try first after the banner does nothing (F2).
- Every row’s `Review` and the `View all` link share `href="/admin/vendors"`. The vendors page has no id param. Alex cannot open that house from the row. The row still uses `hover:bg-muted/30` even though `onRowClick` is unset, so the table looks clickable (F5).
- The overview table does not use `AdminDataTable`’s selectable mode. There is no bulk action and no shortcut on this screen. That is acceptable for a preview only if each row has a real destination (F5).
- The moderation badge adds `openReports` and `flaggedCostumes`. The “Flagged looks” tile is only `flaggedCostumes`. Alex cannot trust the two numbers as the same queue (F9).

### Sam — keyboard and screen reader

- While `loading` is true, the page is four skeleton blocks. `Skeleton` is a plain `div` with `animate-pulse`. There is no heading, no status text, and no `aria-busy` (F8). Auth loading and a non-admin render `null`, so the main region is empty with no explanation (F8).
- The loaded page has a real `h1` (“Housekeeping”), a nav `aria-label="Admin navigation"`, text on every rail item, a named theme switch, and a text CTA. Those parts are in good shape.
- Repeated `Review` links have the same accessible name and the same destination, so the house name in the previous cell is the only way to tell them apart (F5).
- The chart’s day labels are `weekday: "narrow"` at `text-[8px]` (`S`/`T` collide). The wrapper has no name. The sum sentence above the chart is the only plain-language summary (F6).
- The mobile nav, below `md`, is a backdrop `div` plus the aside. The hamburger has `aria-label="Open menu"` and no `aria-expanded`. Source has no Escape handler, no `role="dialog"`, and no focus trap (F13).
- Status and flagged state are not color-only: the chip prints the status word, and the flagged row prints “Flagged listing”. That part holds.

## All findings

16 findings. P0: 0. P1: 3. P2: 9. P3: 4. Uncapped.

| ID | P | H | Where | What | Fix |
|----|---|---|-------|------|-----|
| F1 | P1 | 6 | `page.tsx` banner; overview body | Only `pendingVendors` feeds `AdminQueueBanner`. `openReports` and `openDisputes` never render here. Count `0` unmounts the band and removes `Open vendor queue`. | One band row per non-zero queue, each linked. When all are zero, keep a clear line plus a text link with the locked CTA. |
| F2 | P1 | 6 | `AdminKpiStrip` on this page | Four tiles are `div`s. Coral and amber read as actions. No tile links to vendors, moderation, reservations, or payouts. | Make each tile a link with the destination in the accessible name. Leave the filled coral button on the band. |
| F3 | P1 | 9 | Page fetches; layout badge fetch | Vendor and moderation catches become `[]` / `null`, then the empty copy. That copy can sit beside a non-zero banner or KPI. Layout badge failure clears badges to `{}` on its own. Overview failure replaces the page and offers no retry. | Failure UI with retry per region. Never use “No pending applications” or “No flagged looks right now.” for a rejected request. |
| F4 | P2 | 2 | “Needs attention” | Rows are static. `Open drawer` goes to `/admin/moderation` with no id. Those drawers start closed and ignore search params. List is hard-capped at 4 with no remainder. | Deep-link each look and open its drawer. Label the header `Open moderation`. Show “N more” from `flaggedCostumes`. |
| F5 | P2 | 7 | Vendor table | `Review` and `View all` both go to `/admin/vendors`. Vendors page has no id param. Rows hover as if they navigate. The pending array is not capped. | Give Review a per-house target the vendors page can open. Remove hover until the row is a control. Cap the preview. |
| F6 | P2 | 2 | “Reservations this week” | Title says this week. Body and `MiniBarChart` say last 7 days. Day labels are narrow weekday letters at `text-[8px]`. Bars animate height via `transition-all`. The chart group has no accessible name. | One time phrase. Name the chart and list day plus count in text. Labels at 12px or better, full weekday abbreviations. Opacity-only motion, with reduced motion respected. |
| F7 | P2 | 4 | Sidebar lockup | Rail background is fixed curtain black. `BrandLockup` still swaps the mark on `.dark`. In light theme the rail paints `snapcos-mark.png` (black hand) on `oklch(0.17 0.02 30)`. Coral, gold, and the white edge remain; the black masses do not separate from the rail. Wordmark ink is forced light, so the wordmark is not the failure. | Always use the light-on-dark mark in this rail, independent of `.dark`. |
| F8 | P2 | 1 | Loading, error, auth gate | Loading has no `h1` and no status text. The skeleton uses `col-span-2` inside `grid-cols-1` below `xl`, which asks for a second column the loaded layout does not (`xl:col-span-2`). Error state drops eyebrow Platform and the locked line (`AdminPageHeader` defaults the eyebrow to “Admin”) and has no retry. Auth and non-admin render `null`. | Keep the Housekeeping `h1` in every state. Add “Loading housekeeping” and a retry. Match the skeleton grid to the loaded grid. Replace the blank gate with a one-line status. |
| F9 | P2 | 4 | Sidebar nav | Ten links, no groups. Moderation badge is `openReports + flaggedCostumes`. The Flagged looks KPI is `flaggedCostumes` only. The active item hides its badge. | Group the rail (queues, records, system). Show the same composition the page explains, or split reports and flagged. Keep the count on the active item. |
| F10 | P2 | 8 | Banner vs KPI strip | Banner is first, then `text-4xl` KPI values dwarf the `text-xl` banner title. The first tile repeats the vendor count. Three of four tiles are queues. | Keep the locked line. Put queue counts in the band at the louder size. Use the strip for actual metrics, without a second vendor headline. |
| F11 | P3 | 2 | Sidebar footer | “Super admin” is hardcoded. The stored role enum is `USER` or `ADMIN`. | Label the signed-in admin “Admin”. |
| F12 | P3 | 8 | Status chip and Review | `StatusChip` is `text-[9px]`. Review is `text-[10px]` with no extra hit area. The pending-only table still spends a column on status. | At least `text-xs` for status. Pad Review for a 44px touch target. Drop the status column on this preview unless the value can vary. |
| F13 | P2 | 3 | Mobile nav | Below `md`, the sheet is a click-backdrop `div`. Hamburger has no `aria-expanded`. No dialog role, no focus trap, no Escape handler in source. | Dialog behavior: expanded state, focus moved into the sheet, Escape and a labeled close. |
| F14 | P3 | 4 | Mobile top bar | Desktop eyebrow is “Ops console”. The `md:hidden` bar says “Admin”. | Use “Ops console” in both. |
| F15 | P3 | 6 | Flagged avatar | `houseInitials(item.name)` uses the costume title. The house name is the line above. | Initials from the house name. |
| F16 | P2 | 4 | `app/layout.tsx` fonts, inherited here | Design context specifies Host Grotesk and Source Sans 3. The root layout loads Fraunces (`--font-display`) and Plus Jakarta Sans (`--font-sans`). This page’s titles and KPI numerals use `font-display`. | Bind those variables to the documented pair. The overview will inherit the fix. |

Questions skipped: delegated summary run.
