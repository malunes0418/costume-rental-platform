⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

# Admin users — design critique

## Target

- Route: `/admin/users`
- Page: `apps/web/src/app/admin/users/page.tsx` (`AdminUsersPage`, client component)
- Layout: `apps/web/src/app/admin/layout.tsx` (curtain-black ops sidebar, mobile top bar, `main` on `bg-muted/40`)
- Navbar: hidden. `apps/web/src/components/ConditionalNavbar.tsx` returns null when `pathname.startsWith("/admin")`.
- One level out from the page: `AdminUser`, `adminListUsers`, and `adminUpdateUserRole` in `apps/web/src/lib/admin.ts`; `Input` in `apps/web/src/components/ui/input.tsx`; `DropdownMenu` primitives in `apps/web/src/components/ui/dropdown-menu.tsx`; `Skeleton`. Shared ops components that this page does not import, checked for pattern comparison: `AdminPageHeader`, `AdminDataTable`, `AdminDetailDrawer`, `AdminKpiStrip`.
- Design context: `.impeccable.md` (admin ops: `AdminPageHeader`, KPI strip, data table, detail drawer, coral primary, curtain-black sidebar).
- Method: source reading only. No detect CLI, no dev server, no browser. Nothing below describes rendered pixels, measured contrast, toast timing, or a live list length.

## Design Health Score

**48 / 100 — Poor** (band used for this degraded report: 0–39 Critical, 40–59 Poor, 60–74 Fair, 75–89 Good, 90–100 Excellent).

Formula: sum of Nielsen scores ÷ 40 × 100. Heuristic total **19 / 40** = 47.5, rounded to 48. Local skill copy contained the heuristic rubric and personas; the separate score-band file was not in the repo, so the band labels above are declared here rather than quoted from a missing `critique.md`.

Cognitive load checklist: **3 failed of 8 — moderate.** The page is visually spare. The load is in the lookup-and-act task, not in decoration.

| Check | Result | Evidence in source |
| --- | --- | --- |
| Single focus | Pass | One search field and one directory. Role actions sit in a menu. |
| Chunking | Pass | One census line and one list. The census can show five peer numbers at equal weight (total, admins, vendors, users, suspended). |
| Grouping | Pass | Header block, then one `rounded-xl border divide-y` list. |
| Visual hierarchy | Pass | Display title, then census and search, then rows. |
| One thing at a time | Fail | Choosing a role and committing it are the same menu click. |
| Minimal choices | Pass | Four menu actions. |
| Working memory | Fail | The menu label is “Manage User” and does not repeat name or email. User id is absent unless `name` is missing. Search lives in `useState`, so it is dropped on refresh. |
| Progressive disclosure | Fail | The menu discloses actions. It never discloses a person record first. |

| # | Heuristic | Score | Why this score |
| --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | Five skeleton rows while loading. Role success and failure call `toast`. Sidebar marks Users active via `pathname.startsWith`. Census is computed from `all`, so a search does not change the numbers. A failed fetch and a query miss both end at “No users found.” |
| 2 | Match between system and the real world | 2 | “Joined”, “Set as User”, and “Remove Suspension” are plain. The title is “Users”. The toast interpolates the raw role string (`USER`, `VENDOR`, `ADMIN`, `SUSPENDED`). The census calls everyone outside admin, vendor, and suspended a “user”. |
| 3 | User control and freedom | 2 | Search text can be deleted. Another menu click can change the role again. Self-changes are disabled. There is no confirm step to cancel, and “Remove Suspension” always writes `USER`. |
| 4 | Consistency and standards | 2 | Header classes mirror `AdminPageHeader`, and the 9px uppercase chip matches other admin status chips. The page does not use `AdminPageHeader`, `AdminDataTable`, or `AdminDetailDrawer`. Unsuspend text uses `text-emerald-600` with no dark variant. |
| 5 | Error prevention | 1 | Current role and the signed-in admin’s own row are disabled. Admin grant, vendor grant, and suspend still commit on click. `reason` is never sent. There is no in-flight lock (vendors page tracks `actioning`; this page does not). |
| 6 | Recognition rather than recall | 2 | Name, email, and role text are on the row. The action control is an icon with no accessible name. The menu does not restate who is being changed. |
| 7 | Flexibility and efficiency of use | 2 | Client filter runs as the admin types, and the field is a native input. No id or role filter, no bulk actions, no query in the URL, no shortcut to focus search. |
| 8 | Aesthetic and minimalist design | 3 | One list, little chrome, no competing cards. The display-scale “Users” heading and the five-count line take more attention than the lookup. |
| 9 | Help users recognize, diagnose, and recover from errors | 2 | Copy is “Failed to load users.” and `e?.message` or “Failed to update role.” The persistent list does not offer retry, and a load error leaves `all` as `[]`. |
| 10 | Help and documentation | 1 | Placeholder “Search by name or email…” matches the filter. Nothing explains what User, Vendor, Admin, or Suspend change for the person. |

## Design specificity

**Low on the page body. The shell is specific; the directory is not.**

The admin layout matches the locked ops chrome: sidebar `bg-[oklch(0.17_0.02_30)]`, eyebrow “Ops console”, coral `bg-primary` active item, `rounded-xl` nav, amber queue badges, `page-bg` with `bg-muted/40` content. `ConditionalNavbar` keeps the storefront navbar off this route.

`AdminUsersPage` then drops into a generic account directory. The eyebrow is “Admin”. The title is “Users”. The body is a flat bordered stack of divs with a kebab. `.impeccable.md` asks admin ops to use `AdminPageHeader`, `AdminKpiStrip`, `AdminDataTable`, and `AdminDetailDrawer`, and to avoid generic SaaS filler. Overview, inventory, moderation, disputes, payouts, audit, and settings already compose those pieces. This route, like vendors and reservations, still hand-rolls the screen.

Brand voice from the design context (“Housekeeping”, “Snap Into Character”, coral primary actions) does not appear in the users copy. There is no primary coral action on the page.

Type is inherited, not chosen here. Root `apps/web/src/app/layout.tsx` sets `--font-sans` to Plus Jakarta Sans and `--font-display` to Fraunces. The users `h1` uses `font-display`. `.impeccable.md` specifies Host Grotesk and Source Sans 3. Both loaded families are on the Impeccable reflex-reject list. That is an app-wide drift visible on this title, not a font decision inside the users file.

## Overall impression

An admin can scan names and change a role, and the dangerous self-edit is blocked. The screen does not support the job of looking a person up and then acting with certainty. Search is a case-insensitive substring on `name` and `email` after `adminListUsers()` returns the full array. The row never becomes a record. The menu writes the new role immediately, omits `reason`, and can only lift a suspension by setting `USER`. Status for the lookup itself is weak: filtered counts stay global, and a failed load uses the same empty sentence as a miss.

## What's working

- The signed-in admin cannot change their own row. Every menu item is `disabled` when `u.id === user?.id`, including suspend. The item for the row’s current role is also disabled, and the last item switches its label between “Suspend User” and “Remove Suspension”.
- Loading, success, and failure are all represented in source. The list waits on five `Skeleton` rows. `handleRoleChange` toasts `User role updated to ${newRole}` after the PATCH, or `e?.message` / “Failed to update role.” on throw. The layout’s Users link is the active coral item when the path starts with `/admin/users`. The mobile menu button has `aria-label="Open menu"`.
- The search placeholder matches the predicate. `items` keeps rows whose `name` or `email` includes the trimmed lowercase query, and the placeholder says “Search by name or email…”. Role text is the role string itself, so ADMIN / VENDOR / SUSPENDED / other is not encoded by color alone. Empty `name` falls back to `User #${u.id}`.

## Priority issues

### F1 — P0 — Role changes commit on the click, and unsuspend always writes USER

**What.** `handleRoleChange` calls `adminUpdateUserRole(userId, newRole)` with no third argument. The helper’s signature is `(userId, role, reason?)` and the JSON body includes `reason`, but this page never supplies it. “Set as User / Vendor / Admin” and “Suspend User” each fire that call directly. “Remove Suspension” calls it with `"USER"` whenever `u.role === "SUSPENDED"`. `AdminUser` stores a single `role` and no previous role, so a suspended vendor is restored as a user. Nothing sets an in-flight id, so the menu can be used again before the first PATCH settles.

**Why.** This is the trust failure on the page. An admin who came to look someone up can grant admin or suspend them with one mis-aimed click, and the client sends no reason the rest of the ops console can show. Lifting a suspension also drops any non-user role the single `role` field can no longer remember.

**Fix.** Open `AdminDetailDrawer` with the person’s name, email, id, and current role, and require an explicit confirm plus a reason before calling `adminUpdateUserRole(id, nextRole, reason)`. For someone who is `SUSPENDED`, ask whether to restore User or Vendor instead of hard-coding `USER`. Ignore further clicks for that id until the request settles. Keep the self-id disable.

### F2 — P1 — Lookup cannot see a match, a miss, and a failed load as different states

**What.** `adminListUsers()` is called with no arguments; the helper has no query type. The visible filter is `u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)`. Id and role are not in that expression. Header figures (`all.length`, admin, vendor, regular, suspended) are reduced from `all`, not from `items`. Suspended is omitted when the count is 0; the others always render. `items.length === 0` renders “No users found.” The `catch` only toasts “Failed to load users.” and `finally` clears loading, leaving `all` as `[]`, so the same sentence is the persistent result of a transport failure.

**Why.** The primary task is to find a person. An id, a role, or a downed request cannot be told apart from “nobody named that.” The census keeps reporting the unfiltered directory while the list is filtered, so the numbers beside the search contradict the rows.

**Fix.** Match `String(u.id)` and `role` in the same client filter. Show a line that uses `items.length` (and the query text when `q` is non-empty). Give a miss its own sentence and a clear-search control. On `catch`, render a persistent error with a retry that calls `adminListUsers` again, and do not reuse the empty-directory sentence. Store the query in the URL so refresh keeps the lookup.

### F3 — P1 — The row never becomes a person record

**What.** Each row is a flex div: initials from the first letters of `name` (or “U”), `name` or `User #id`, `email`, “Joined {date}” with `hidden sm:block`, `RoleChip`, and the menu. There is no link, no `onRowClick`, and no drawer. `DropdownMenuLabel` is the fixed string “Manage User”. `AdminDetailDrawer` already provides a dialog, Escape to close, and a footer slot, and sibling ops pages use it for inspect-then-act. This page does not.

**Why.** The admin has to remember which row the open menu belongs to. The five fields on `AdminUser` never get a focused reading, and the source shows no path from this row to the vendor queue, reservations, or audit log.

**Fix.** Use `AdminDataTable` (or an equivalent row control) and open `AdminDetailDrawer` before any mutation. Repeat name, email, and id in the drawer header. Keep role actions in the drawer footer, next to that identity. Add links only to routes that already exist; do not invent fields the `AdminUser` type does not include.

### F4 — P1 — Search and the row action are unlabeled, and the search focus ring is zeroed

**What.** The search `Input` has a placeholder and no `<label>`, `aria-label`, or `aria-labelledby`. The magnifying-glass icon is an unlabeled sibling. The menu trigger is a `<button>` whose only content is `DotsHorizontalIcon`, with no `aria-label`. The input `className` includes `focus-visible:ring-0`. `Input` applies `focus-visible:ring-[3px]` and `focus-visible:ring-ring/40` through `cn()`, so the later ring width wins and the ring is gone. `focus-visible:border-ring` from the shared input is still present.

**Why.** Keyboard and screen-reader use of this directory depends on those two controls. A repeated unlabeled button does not say which person it will change. Removing the ring leaves a border-color change as the focus signal on the only lookup field.

**Fix.** Label the field “Search by name or email” (visible or `aria-label`). Set the trigger to `aria-label={`Actions for ${u.name || u.email || u.id}`}` and `type="button"`. Delete `focus-visible:ring-0` so the shared input ring stays.

### F5 — P2 — The directory ignores the ops page pattern the rest of the console is moving toward

**What.** The header duplicates `AdminPageHeader` classes (`text-[10px]` eyebrow, `font-display` `text-4xl md:text-5xl` title, `sm:flex-row sm:items-end`) and the default eyebrow “Admin”, but it does not render that component. The list is not `AdminDataTable` (which is a `<table>` with column headers, empty title plus description, and a footer slot). Counts are not `AdminKpiStrip`. “Remove Suspension” uses `text-emerald-600` with no `dark:` class; `AdminKpiStrip` pairs emerald with `dark:text-emerald-400`. There is no coral primary action. `RoleChip` uses the same `text-[9px] uppercase tracking-widest` recipe as inventory, moderation, disputes, payouts, reservations, and vendors, so the tiny chip is shared, and it is still the only status scan on a long row.

**Why.** The design context treats admin as one ops console, with inspect and reason on a drawer and tables for dense records. This route still reads as a stock user admin, which is the filler the brand direction tells the product to avoid. Vendors and reservations are bespoke too, so the break is a cluster, and this page is the one that mutates identity.

**Fix.** Compose the screen from `AdminPageHeader` (eyebrow and title in the ops voice already used on Housekeeping), a filter-aware count, `AdminDataTable`, and `AdminDetailDrawer`. Use destructive styling from `DropdownMenuItem`’s `variant="destructive"` or the drawer footer, and a tokenized success color if unsuspend stays green. Raise the role label above the 9px chip if this row remains the only place the role can be read.

## Persona red flags for an admin looking up a person

Walked from source as the admin who arrives with a person in mind (a name, an email, or an id) and needs to see who that is before changing access. Not observed in a browser.

- An id the admin already has is not a lookup key. The filter never reads `u.id`. The id appears on the row only in the fallback `User #${u.id}` when `name` is missing.
- The census does not follow the search. After typing, the admin still sees total, admins, vendors, and users from the full array, so the header can imply a population the list is no longer showing.
- A failed load and a failed search share “No users found.” The only extra signal for failure is `toast.error("Failed to load users.")`, which this page does not also render inline.
- Opening actions does not confirm the person. The menu title is “Manage User” for every row. Name and email stay on the row behind the menu.
- Suspend and unsuspend are role replacements. “Remove Suspension” writes `USER`. If the admin looked up a vendor who is currently `SUSPENDED`, the menu cannot put them back to `VENDOR`.
- Nothing on the row connects to the rest of that person’s work. The type exposes `id`, `name`, `email`, `role`, and `created_at` only, and the page has no inspect surface that could point at vendors, reservations, or audit.
- The only action control has no accessible name, and the search field has no label, so a keyboard-only pass through the directory does not hear which person a button belongs to.
- The query is component state. Leaving the route or refreshing drops it, and the page has to be searched again.

## All findings

| ID | Severity | Area | Finding |
| --- | --- | --- | --- |
| F1 | P0 | Error prevention, control | Menu items call `adminUpdateUserRole` immediately. `reason` is omitted. Unsuspend always sends `USER`. No per-row in-flight lock. |
| F2 | P1 | Flexibility, visibility, recovery | Filter is name/email substring on the full client array. Census uses `all`. Empty copy is shared by a miss and a failed fetch. Query is not in the URL. |
| F3 | P1 | Recognition, progressive disclosure | No drawer, link, or id column. Menu label is “Manage User”. `AdminDetailDrawer` is unused. |
| F4 | P1 | Accessibility | Search has no label. Kebab button has no accessible name. `focus-visible:ring-0` overrides the shared input ring. |
| F5 | P2 | Consistency, aesthetic specificity | Hand-rolled header and div list instead of `AdminPageHeader` / `AdminDataTable` / `AdminKpiStrip` / `AdminDetailDrawer`. No coral primary action. Generic “Admin” / “Users” copy. |
| F6 | P2 | Visibility | Suspended count is hidden at zero; total, admins, vendors, and users always show. None of the five figures use the filtered `items` array. |
| F7 | P2 | Structure | Rows are `div`s with no column headers. Joined date is `hidden` below `sm`. The row stays a single non-wrapping flex line; name and email use `truncate`. |
| F8 | P2 | Real-world language | Success toast uses the raw role enum. Census label for the residual bucket is “user”. |
| F9 | P2 | Shell navigation | Admin sidebar lists 10 peer destinations (Overview through Settings) at one uppercase style. Users has no badge. The lookup entry sits in that full list. |
| F10 | P3 | Scan size | `RoleChip` is `text-[9px]`, the same recipe as other admin status chips, and on this page it is the only role readout. |
| F11 | P3 | Color token | “Remove Suspension” uses `text-emerald-600` and `focus:text-emerald-600` with no dark variant. `AdminKpiStrip` uses emerald with `dark:text-emerald-400`. |
| F12 | P3 | Robustness | `RoleChip` picks classes from `role.toUpperCase()`. Counts, disabled checks, and the suspend toggle compare to exact `"ADMIN"`, `"VENDOR"`, `"USER"`, and `"SUSPENDED"`. A different case would style one way and act another. Not claimed as live API data. |
| F13 | P3 | Help | No inline explanation of what each role or a suspension changes. |
| F14 | P3 | Document title | The client page exports no `metadata`. Tab title falls through to the root default in `apps/web/src/app/layout.tsx`. |
| F15 | P3 | Brand type | `font-display` on the title resolves to Fraunces; body sans is Plus Jakarta Sans (`layout.tsx`). Design context names Host Grotesk and Source Sans 3. Inherited by this page. |
| F16 | P2 | Error prevention | A second click is not ignored while `handleRoleChange` is awaiting. Local `setAll` runs only after success, so two in-flight calls can finish out of order. |

## Questions skipped

Delegated summary run. No clarifying questions. Detect CLI and live browser were skipped on purpose. Left unresolved on purpose, because they are not in the source: rendered contrast, toast duration, how many users the endpoint returns, and the exact string of a thrown API error beyond the page’s fallback copy.
