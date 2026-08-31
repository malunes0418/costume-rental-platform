# Costume Search Autocomplete — Design Spec

**Date:** 2026-08-31  
**Status:** Approved  
**Source:** Brainstorming session (marketplace live-filter + off-page dropdown)

---

## Understanding Summary

- **What:** Navbar search becomes live. On the marketplace it filters the costume grid as you type. On every other page it shows a dropdown of matches.
- **Why:** Renters should see matches without submitting a form. The marketplace already *is* the results view; other pages need a compact overlay so search does not replace the current screen.
- **Who:** Anyone using the SnapCos navbar search (guests and signed-in users). Vendor/admin pages use the same navbar, so they get the dropdown too.
- **Success:** Typing “elsa” on `/` updates the listing cards (and `?q=elsa`) without a dropdown. Typing the same query on `/costumes/:id` shows a dropdown; click opens that costume; Enter/Search opens the marketplace for that query.

---

## Decisions

| Topic | Decision |
|-------|----------|
| Marketplace (`/`) | Live-filter the existing card grid. **No dropdown.** |
| Other pages | Dropdown of matches under the search pill. |
| Click a dropdown row | Navigate to `/costumes/:id`. |
| Enter / Search button | Navigate to `/?q=…`. On `/`, apply immediately (do not wait for debounce). Off `/`, go to marketplace with only `q` (no filters from the previous page). |
| Match fields | Costume **name**, **theme**, or **category** (OR). Description is not searched. |
| Existing marketplace filters | **Kept.** `q` ANDs with current `category`, `size`, `gender`, `theme`, `ownerId`, sort. |
| API | Reuse `GET /api/costumes`. No `/suggest` endpoint. |
| Debounce | 300ms after the last keystroke before URL update or suggest fetch. |
| Dropdown size | `pageSize: 8`. |
| URL on marketplace | `router.replace` after debounce so each keystroke is not a history entry. Empty input **removes** `q` and resets `page`. |

---

## Non-Goals

- Searching description, vendor name, or `category_label`
- Dedicated suggest/autocomplete API
- Client-side catalog cache
- Changing marketplace card layout, sort, or filter sidebar
- Search on vendor/admin inventory tables (those keep their own local search)
- Instant grid updates on every keystroke (must debounce)

---

## Architecture

One matching rule, two presentations of the same list API.

```
Navbar CostumeSearch
  ├─ pathname === "/"  → debounce → router.replace(?q=) → MarketplacePage listCostumes(serverQuery)
  └─ pathname !== "/"  → debounce → listCostumes({ q, pageSize: 8 }) → SearchSuggestions
        ├─ click / Enter on highlighted row → /costumes/:id
        └─ form submit                    → /?q=
```

`CostumeService.list` stays the only server entry. Extract a pure `buildCostumeListWhere(query)` helper so matching is unit-testable without MySQL.

---

## Backend

### `q` matching

Today: `where.name = { [Op.like]: '%${q}%' }`.

Change: if `q` is non-empty after trim:

```
Op.or: [
  { name:     { [Op.like]: `%${escaped}%` } },
  { theme:    { [Op.like]: `%${escaped}%` } },
  { category: { [Op.like]: `%${escaped}%` } }
]
```

`escaped` treats `%` and `_` in the user string as literals (escape them) so a typed `%` cannot match the whole catalog.

If the request also has `category` / `theme` / `size` / `gender` / `ownerId`, those remain **AND** conditions on the same `where`. Example: `q=elsa` and `category=cosplay` means “name, theme, or category contains elsa” **and** `category` is exactly `cosplay`.

Matching is case-insensitive under the existing MySQL collation. Do not switch to raw SQL concatenation.

### Unchanged

- Only `is_active: true` and `status: 'ACTIVE'` listings
- Pagination, sort, images include
- `CostumeListQuerySchema` (`q` remains an optional string)

---

## Frontend

### Files

| File | Role |
|------|------|
| `apps/web/src/components/search/CostumeSearch.tsx` | Shared pill used by desktop and mobile navbar. Debounce, mode switch, submit, highlight index. |
| `apps/web/src/components/search/SearchSuggestions.tsx` | Dropdown listbox. Not rendered on `/`. |
| `apps/web/src/components/Navbar.tsx` | Replace duplicated `NavbarSearch` / `NavbarSearchMobile` with `CostumeSearch`. |
| `apps/web/src/app/page.tsx` | No structural change. Already loads from URL `q`. |
| `apps/backend/src/services/CostumeService.ts` | Use `buildCostumeListWhere`. |
| `apps/backend/src/services/costumeListWhere.ts` | Pure where-builder. |
| `apps/backend/src/services/costumeListWhere.test.ts` | Unit tests. |

### `CostumeSearch` behavior

- Controlled input, placeholder unchanged: “Search costumes, themes, characters…”
- `autoComplete="off"`, `role="combobox"` when dropdown mode is possible
- **Marketplace:** never open the dropdown. After 300ms, `replace` current marketplace params with updated `q`, delete `page`.
- **Elsewhere:** after 300ms, if trimmed `q` is non-empty, fetch suggestions. Ignore stale responses (incrementing request id or `AbortController`).
- **Submit:** always `push` to `/?q=` (or `/` if empty). Do not copy non-marketplace query params.
- **Flush:** Enter or Search on `/` writes the URL immediately (cancel pending debounce).
- Empty query: close dropdown; on `/`, strip `q`.

### `SearchSuggestions`

Rows: primary image (or placeholder), **name**, secondary line of theme and/or category, price via existing `getCostumePricingSummary`.

States:

- Loading: compact spinner in the list
- Empty: `No costumes match “{q}”`
- Error: `Couldn’t load matches` — Enter/Search still works
- Open: `role="listbox"`; options `role="option"`. Do **not** auto-highlight the first row — unhighlighted Enter submits to the marketplace. Arrow Down starts the highlight at index 0; Enter on a highlight goes to that costume (prevent form submit). Escape and click-outside/blur close without navigation. Option `mousedown` uses `preventDefault` so the click lands before blur closes the list.

Portal the list (same idea as `AddressAutocompleteInput`) so the navbar does not clip it.

### Mobile

The sheet/menu search uses the same `CostumeSearch`. On `/` it live-filters; elsewhere it shows the dropdown. Submitting still closes the mobile menu (existing `onNavigate`).

---

## Data Flow

1. Input value updates on every keystroke (local state only).
2. 300ms after the last change:
   - `/` → URL `q` via `replace`
   - other routes → `listCostumes({ q, pageSize: 8 })`
3. Marketplace `useEffect` depends on `searchParams` and refetches as today.
4. Click suggestion → `push(/costumes/:id)`, close dropdown.
5. Submit → `push(/?q=trimmed)` (or `/` if empty).

---

## Error Handling

| Situation | Behavior |
|-----------|----------|
| Marketplace list fetch fails | Existing marketplace error alert. Search does not add another. |
| Suggest fetch fails | Dropdown line “Couldn’t load matches”. Query kept. Submit still goes to marketplace. |
| No rows | Dropdown empty copy, or existing marketplace empty state on `/`. |
| Overlapping requests | Drop stale results. |
| Escape / outside click / blur | Close dropdown; do not change `q`. |
| Overlong `q` | Existing Zod/list query string rules. Sequelize binds `LIKE` values. |

---

## Testing

### Automated (backend Vitest)

`buildCostumeListWhere`:

1. `q=elsa` → `Op.or` on `name`, `theme`, `category` with escaped `LIKE`
2. `q` + `category=cosplay` → OR clause **and** exact category
3. Empty / missing `q` → no name/theme/category OR
4. `q` containing `%` or `_` → those characters escaped in the pattern
5. `size` / `gender` / `theme` / `ownerId` still set as equality filters

No new web test runner.

### Browser verification

- `/`: type “elsa” → grid updates after pause; URL has `?q=elsa`; category chip stays if it was set
- `/`: clear the box → `q` removed; catalog (with remaining filters) returns
- `/costumes/:id`: type → dropdown; click row → that costume; Enter (no highlight) → marketplace with `q`
- Arrow + Enter on a highlight → costume detail, not marketplace
- Escape / click outside closes dropdown
- Kill/fail the suggest request → error line; Search still navigates to `/`

---

## Out of Scope Later

A dedicated `/api/costumes/suggest` with a slim DTO is acceptable **only if** the dropdown feels slow with full list payloads. Do not build it in this pass.
