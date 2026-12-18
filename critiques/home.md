⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/`
- Page: `apps/web/src/app/page.tsx` (`Home` suspends `MarketplacePageInner`; no `page.tsx` route title)
- Layout: `apps/web/src/app/layout.tsx`. `ConditionalNavbar` renders `Navbar` on `/` (it returns null for `/admin`, `/vendor`, `/login`, `/register`, and `/oauth`). The layout also wraps the page in `ThemeProvider` (`defaultTheme="system"`), `AuthProvider`, `CartProvider`, `MessengerProvider`, `Toaster` (`position="top-right"`), a fixed noise overlay, and `MessengerDock`.
- Direct components: `MarketplaceHero` (`variant="browse"`), `FilterSidebar`, `MobileFilters`, `ResultsToolbar`, `FilterChips`, `CostumeCard` / `CostumeCardSkeleton`, `MarketplaceLoadingStage`, `Button`, `Alert`. `Navbar` adds `CategoryNav`, `CostumeSearch`, and the account menu. Inline on the page: the approved-vendor scope bar and `EmptyState`.

## Design Health Score

Cognitive load is moderate: 2 of 8 checklist items fail. Grouping, hierarchy, and progressive disclosure hold. The sidebar is four sections (size, gender, theme, price), which is the working-memory limit, and the nine category pills are the locked taxonomy in one rail. Single focus fails because the hero sentence and the `StatChip` repeat the sidebar and the toolbar (F1, F10, F16). Working memory fails because size, gender, theme, and price describe the current page, and "My Listings" is not in the URL (F2, F3, F7). The rail, sidebar, chips, and toolbar together are the locked storefront, so that density is not scored as a defect.

| # | Heuristic | Score | Reason | Next point |
| --- | --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | Skeletons, the "Applied" pill, chips, and "Page N of M" exist. The toolbar count, the price slider, a failed load, and the admin blank main still disagree with the grid. | F1, F2, F4 |
| 2 | Match between system and real world | 3 | The unfiltered hero uses the locked lines, and empty copy is in-world. Scope labels, account-menu names, "Clear facets", and the hero subtitle slip into generic catalog English. | F8, F9, F10, F27 |
| 3 | User control and freedom | 3 | Chips remove one filter, "Clear all" resets the URL, and the mobile sheet has "Show results". "My Listings" is outside that exit. | F7 |
| 4 | Consistency and standards | 2 | The shell matches the storefront lock. Facet checkboxes store one value, card categories use a second label, and the layout loads a different type pair. | F5, F11, F15 |
| 5 | Error prevention | 2 | Price inputs clamp, and empty numbers are ignored. The slider domain, the facet list, and the checkbox affordance let a renter commit a filter the catalog will not honor. | F2, F3, F5 |
| 6 | Recognition rather than recall | 2 | Category, sort, chips, and peso price are on screen. The facet list looks complete, the view icons are unnamed, and the home search claims a listbox that is not mounted. | F3, F12, F18 |
| 7 | Flexibility and efficiency of use | 2 | URL state, category pills, and price sort are real accelerators. Search disappears between the `sm` and `md` breakpoints, and the view toggle is a pair of unnamed 32px icons. | F6, F12 |
| 8 | Aesthetic and minimalist design | 3 | The page is the locked compact catalog: hero, sidebar, toolbar, chips, dense product grid. The metric chip, the empty-state icon tile, and the instructional subtitle are extra. | F17, F24 |
| 9 | Recognize, diagnose, and recover from errors | 2 | A failed fetch renders `Alert` with `e.message` or "Failed to load costumes", and the URL filters stay. The empty stage offers the wrong recovery, and the alert has no retry. | F4, F14 |
| 10 | Help and documentation | 1 | The only task hint is the mobile sheet line "Categories stay in the top nav." Price mode and size have no hint on the desktop sidebar. | F28 |

**Total: 22/40 — Acceptable** (band 20–27). No heuristic is n/a, so the 40-point bands apply directly (55%). A 4 would mean every action on that heuristic is genuinely excellent. None are.

## Design specificity

Authored for SnapCos. Judged against `.impeccable.md` before the defects below.

The locked storefront is what this route renders:

- Unfiltered hero eyebrow `THE CATALOG · FRONT OF HOUSE` and `h1` `Snap Into Character` (`MarketplaceHero`, `variant="browse"`).
- Pill search in `Navbar` (`CostumeSearch`, `.navbar-search-rail`, `rounded-full`).
- Category rail (`navbar-category-pill` / `navbar-category-pill--active`) instead of a category block in the sidebar. The sidebar comment says category lives in the top nav, and `DESKTOP_FILTER_SECTIONS` is size, gender, theme, price.
- Filter sidebar, `FilterChips`, `ResultsToolbar`, and `marketplace-card-grid` (`repeat(auto-fill, minmax(220px, 1fr))`).
- Coral primary: active pills, the vendor segment, `Button` default (`bg-primary`) on Next, the empty-state link (`bg-primary`), and `.costume-card-price` in `text-primary`.
- Real card data only. `CostumeCard` prints `formatPeso`, the pricing label, the name, and category · size · theme. It does not render a rating, a sold count, or a strike-through price.

The interchangeable seams are the layout type (F15), the vendor scope words (F8), the account-menu names (F9), the metric chip (F16, F24), and a handful of generic phrases (F10, F25, F26, F27). Those are findings. They sit inside a SnapCos catalog, not a template that could be reskinned for any marketplace.

Ban check on this page and the components it renders directly:

- Side stripes wider than 1px are absent. List rows use `.panel-card::before`, a 2px top hairline. `.navbar-stage-line` and `.costume-card-frame::after` are 2px stage lines along the bottom edge.
- Gradient text is absent. No `background-clip: text` in `apps/web/src`. Gradients on this route are surface washes (`.marketplace-hero-glow`, `.marketplace-shell`, `.navbar-shell`) and those stage lines.
- The card grid is the locked product grid (image, coral price, name, meta). It is not a repeated icon-plus-heading-plus-text card. The browse `StatChip` is the separate hero-metric pattern (F24).

## Overall impression

This is the SnapCos floor: the locked hero lines, a category rail, a filter sidebar, chips, and a dense costume grid with real peso prices. The grid then undercuts itself. The toolbar treats the cards on this page as the result set, and size, theme, and price are built from those same cards, so a renter cannot trust the number or the filters. The single biggest opportunity is to make the count and the filters describe the whole catalog.

## What's working

- The unfiltered hero is the locked pair, in a compact `header` with `.navbar-stage-line`, and the `h1` scales from `text-3xl` to `text-5xl`. Category filtering stays in `CategoryNav`. The sidebar does not repeat it.
- `CostumeCard` `variant="grid"` leads with the coral peso amount and `pricingSummary.label`, then the name and `category · size · theme`. Own listings get the gold `Your listing` badge. Other listings get `WishlistButton`. Nothing on the card is a fabricated rating or discount.
- Browse state that the API accepts (`q`, `category`, `size`, `gender`, `theme`, `price_asc` / `price_desc`, `view`, `page`) is written to the URL by `updateParams`. First paint uses `MarketplaceLoadingStage` (`role="status"`, `aria-busy`, "Loading marketplace"). A refetch swaps in `CostumeCardSkeleton`. The empty titles are "No costumes in the wings." and "No listings on stage yet."

## Priority issues

### F1 — P1 — The toolbar count is the page window

`ResultsToolbar` receives `count={filteredItems.length}` and `total={total}`. The big `font-display` number is how many cards survived on this page (at most `PAGE_SIZE` of 12). When that differs from `total`, the line reads "{count} of {total}" plus the uppercase word "results". `MarketplaceHero` independently shows `total` in a `StatChip` labeled "Available". A catalog of 40 with a full first page says "12 of 40 results" next to "40 Available".

It matters because the primary job is to judge whether the floor has a look. The largest number in the toolbar is the page length.

Fix: show the server match count as the result number. Keep "Page {page} of {pages}" as the page window, which the pager already prints.

### F2 — P1 — Price filters this page only

`serverQuery` sends `page`, `pageSize`, `q`, `category`, `size`, `gender`, `theme`, and a price sort. It never sends `priceMin` or `priceMax`. `filteredItems` then drops cards on the current page whose `getCostumePricingSummary` amount falls outside the range. `canNext` still uses `page * PAGE_SIZE < total`, so Next stays available after the grid has been emptied by price. `priceBounds` is the min and max of `items`, and `{ min: 0, max: 10000 }` when `items.length === 0`. The price block does not use `FacetSectionSkeleton`, so the first load (empty `items`, `isLoading`) renders ₱0 – ₱10,000.

It matters because the hero tells renters to filter by budget, and the slider looks like a catalog control. A budget that misses this page looks like an empty floor, and the fallback range is not data.

Fix: send the range to `listCostumes` and derive the slider domain from the catalog. While `isLoading`, skeleton the price block instead of showing 0–10000.

### F3 — P1 — Facets are the current page's values

`facets` walks `items` and collects `size`, `gender`, and `theme`. `FilterSidebar` hides a section when its array is empty and lists only those strings. Checking one calls `onChange({ size: checked ? size : undefined })`, which refetches, which rebuilds the list from the filtered page. Values that were not on this page never appear. Values that were on this page disappear after the refetch.

It matters because the sidebar reads as the catalog's sizes and themes. A size on page 2 cannot be chosen from page 1.

Fix: load facet values from the catalog, independent of the current page, and keep the unselected options visible after one is chosen.

### F4 — P1 — A failed load also shows the empty stage

`listCostumes` failure sets `error` to `e.message` when `e` is an `ApiError`, otherwise "Failed to load costumes". `items` stays at its initial `[]` on a first load. The render then shows the destructive `Alert` and, because `filteredItems.length` is 0, `EmptyState`: "No costumes in the wings." and "Adjust filters or search terms". The alert has no retry. The empty CTA is a link to `/`.

It matters because a down API and an empty catalog ask for opposite next steps. The renter who clears filters is still looking at a failed request.

Fix: when `error` is set, render the alert and a retry that runs the same query. Reserve `EmptyState` for a successful empty list.

### F5 — P1 — Checkboxes that store one value

`CheckboxOption` is `type="checkbox"`. `filters.size`, `filters.gender`, and `filters.theme` are each one string. Checking a second box replaces the first. The coral row (`bg-brand-coral-soft/60`) makes the survivor look selected and the previous one look cleared.

It matters because a renter assembling a size and a second size will lose the first without a warning. The control says "any of these" and the state says "only this".

Fix: use radios for one value, or send a real multi-value filter if the API accepts it. Match the control to the payload.

## Persona red flags

### Renter browsing

The primary action is to find a look and open it. The path in source is `CostumeSearch` or a `navbar-category-pill`, then `FilterSidebar` / `MobileFilters`, then a `CostumeCard` link to `/costumes/{id}`.

What fails them:

- From the `sm` breakpoint up, the desktop search is `hidden` until `md` (`CostumeSearch` `variant="desktop"`). The menu that holds `variant="mobile"` is `.navbar-mobile-menu-btn`, shown only inside `max-width: 639px`. Between those two rules the pill search is not in the header (F6).
- The hero still says "Filter by character, size, and budget" whenever `q` and `category` are empty, including when size, gender, theme, or price are on. There is no character control. `hasFilters` is `Boolean(query || category)` (F10).
- The toolbar's big number is this page's card count (F1). The price slider and the size/theme lists are this page's values (F2, F3). The checkboxes accept one value each (F5).
- A failed fetch sits above "No costumes in the wings." (F4).
- The view control is `GridIcon` and `ViewHorizontalIcon` at `size-8`, with `aria-pressed` and no name (F12). The category rail scrolls with `scrollbar-width: none` (F20). Slider thumbs are `size-4` (F21).

### Approved vendor

The primary action on this page is the scope switch: "All Listings" or "My Listings", then the same grid. The bar renders only when `user.vendor_status === "APPROVED"`. "My Listings" sets `serverQuery.ownerId` to `user.id`.

What fails them:

- The control says "All Listings", "My Listings", "Viewing your catalog", and "Viewing the full catalog" (F8). The account menu item that leaves this page says "Vendor Dashboard" (F9).
- `ownerScope` is `useState("all")`. Refresh drops "My Listings". `handleClearAll` and the empty-state `href="/"` clear the query string and leave the state on "mine" (F7).
- The grid never passes `statusLabel`. A vendor's own card shows the gold "Your listing" badge and the same price/name/meta as a public card. `STATUS_TONE_CLASSES` (live, draft, flagged, hidden) is unused here (F23).
- Their facet list is still the current page of that owner query, so a size on a later page of their own house is missing (F3).

### Admin

The primary action this route allows is to leave. Once `user.role === "ADMIN"`, an effect calls `router.replace("/admin")` and the page `return null`. That matches Housekeeping as the admin home. The failure is the blank handoff.

What fails them:

- The main column renders the catalog until `user` is an admin, then renders nothing. There is no status line in the blank (F13).
- `ConditionalNavbar` hides `Navbar` only when the path starts with `/admin`. While the path is still `/`, the menu item is "Admin Dashboard", not "Housekeeping" (F9, F13).
- `MessengerDock` returns null for `ADMIN`. The navbar and the empty main are what remain until the replace.

## All findings

| ID | P | H | Where | What | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | P1 | 1 | `ResultsToolbar` `count={filteredItems.length}` | The display number is this page's card count, max 12, labeled "results". When `total` differs it appends "of {total}". The hero chip shows `total` as "Available". | Use the server match count as the result number. Leave the page window to "Page N of M". |
| F2 | P1 | 1, 5 | `serverQuery`, `priceBounds`, `filteredItems` | Price is not sent to `listCostumes`. The slider domain is the current page, or ₱0–₱10,000 when `items` is empty. The price block has no loading skeleton. Next/Prev still follow the unfiltered `total`. | Send the range to the API, build bounds from the catalog, and skeleton the price block while `isLoading`. |
| F3 | P1 | 5, 6 | `facets` `useMemo`; `FilterSidebar` | Size, gender, and theme options are the unique strings on this page. A checked value refetches and the other options drop out. | Load facets from the catalog and keep unselected options visible. |
| F4 | P1 | 1, 9 | `error && Alert`, then `EmptyState` | First-load failure leaves `items` empty, so the alert and "No costumes in the wings." both render. The alert has no retry. The empty copy says to adjust filters. | On `error`, show the alert and a retry only. |
| F5 | P1 | 4, 5 | `CheckboxOption` | Checkboxes write a single `size`, `gender`, or `theme` string. A second check replaces the first. | Radios for one value, or a real multi-value query. |
| F6 | P2 | 7 | `CostumeSearch` `hidden md:flex`; `.navbar-mobile-menu-btn` | Desktop search is hidden below `md`. The mobile menu, which contains the other search, is `display: flex` only at `max-width: 639px`. | Show the search through `sm`, or keep the menu button until the desktop field is visible. |
| F7 | P2 | 3 | `ownerScope` | "My Listings" is component state. Refresh returns to "all". `handleClearAll` and `EmptyState`'s `href="/"` clear the URL and leave "mine" in place. | Store scope in the query string and include it in Clear all. |
| F8 | P2 | 2 | Vendor scope bar | Visible copy is "All Listings", "My Listings", "Viewing your catalog", "Viewing the full catalog". | Use the house words already locked for a vendor's collection. |
| F9 | P2 | 2 | `Navbar` account menu and mobile nav | Links read "Vendor Dashboard", "Admin Dashboard", "Reservations", "Subscription". The locked surfaces are Front of house, Housekeeping, and Pay by house. | Use those names on the links that leave `/`. |
| F10 | P2 | 2 | `MarketplaceHero` browse subtitle | Unfiltered sentence is "Filter by character, size, and budget". `hasFilters` ignores size, gender, theme, and price, so that sentence stays up while those filters are on. There is no character control. The filtered sentence says "verified vendors"; `CostumeCard` shows no house and no verification. | Name the controls that exist. Drive the filtered subtitle from every active filter. Show the house on the card, or drop the vendor claim. |
| F11 | P2 | 4 | `categoryLabel` vs `displayCategory` | Rail, chips, and the filtered `h1` use the short labels Halloween, Historical, and Anime. Card meta uses the stored category string. | One label helper for the rail, the chip, the hero, and the card. |
| F12 | P2 | 6, 7 | `ResultsToolbar` view group | `GridIcon` and `ViewHorizontalIcon` at `size-8`, `aria-pressed` only, group label "View mode". The buttons have no name. | `aria-label` "Grid" and "List", and a 44px target. |
| F13 | P2 | 1 | Admin branch in `page.tsx` | `return null` while `router.replace("/admin")` runs. No status sentence. `Navbar` stays because the path is still `/`. | One line in the main column ("Opening Housekeeping") until the route changes. |
| F14 | P2 | 9 | `myWishlist().catch(() => {})` | A failed wishlist load clears nothing and says nothing. Hearts stay unsaved. | A short failure by the grid, or one retry. |
| F15 | P2 | 4 | `layout.tsx` font loaders | `Fraunces` is `--font-display`. `Plus_Jakarta_Sans` is `--font-sans`. `.font-display` and `body` use those variables. The brief locks Host Grotesk and Source Sans 3. | Point the two variables at the locked families. |
| F16 | P2 | 1 | `MarketplaceHero` on `/` | The page never passes `filteredCount`, so `showMatching` is always false. The chip always says "Available" and always shows server `total`, including the previous total while `isLoading` is true. | Remove the browse chip (F24). Do not keep a second number that can go stale. |
| F17 | P2 | 8 | `EmptyState` | A `size-16` rounded tile holds a `size-8` `Search` icon. Both copy branches blame filters. The CTA is `<Link href="/">` "Clear all filters", which does nothing when the URL is already `/`. | Separate empty catalog, no matches, and an empty house. Call `handleClearAll`, and hide the CTA when no filter is applied. Drop the icon tile. |
| F18 | P2 | 6 | `CostumeSearch` when `pathname === "/"` | The input is `role="combobox"` with `aria-autocomplete="list"` and `aria-controls` a listbox. `SearchSuggestions` is not rendered on `/`. Typing debounces straight into the query string. | On `/`, use `role="searchbox"` and drop the listbox attributes. |
| F19 | P2 | 6 | `CostumeCard` grid and list | Grid name is a `<p>` inside a `tabIndex={-1}` `aria-hidden` link, plus the image link and the arrow link (`aria-label={`View ${name}`}`). List exposes the image link, an `h3` link, and the arrow. | One link per card. Put the visible name in that link. |
| F20 | P2 | 6 | `.navbar-category-rail` | `overflow-x-auto`, `scrollbar-width: none`, and the webkit scrollbar `display: none`. Nine pills: All, Superheroes, Halloween, Historical, Anime, Movies & TV, Theatrical, Sci-Fi, Other. | A fade or a scroll button when the row overflows. |
| F21 | P2 | 7 | Slider, view toggle, pager, utility buttons | `RangeSlider` thumbs are `size-4` on an `h-1.5` track. View buttons are `size-8`. Pagination uses `Button` default `h-8`. `.navbar-utility-btn` and `.navbar-mobile-menu-btn` are `2.25rem`. Category pills are `padding: 0.375rem 0.875rem` at `font-size: 0.6875rem`. | 44px targets on the thumbs, the view toggle, the pager, the utility icons, and the pills. |
| F22 | P2 | 6 | Category pills, `.marketplace-segment-btn`, filter chips, empty CTA | These controls set color and background only. `Button` sets `focus-visible:ring-3 focus-visible:ring-ring/50`. | Use that ring on the pills, the segment, the chips, and the empty-state link. |
| F23 | P2 | 2 | `CostumeCard` call on `/` | `statusLabel` is never passed. "My Listings" adds only the gold "Your listing" badge. Draft, flagged, and hidden have tones on the card component and are unused here. | Pass `costume.status` through the existing tone map. |
| F24 | P3 | 8 | `StatChip` in the browse hero | `font-display text-2xl` number plus a 10px uppercase label (`Available`), the hero-metric pattern, beside the locked title. | Remove the chip from `variant="browse"`. The toolbar owns the count (F1). |
| F25 | P3 | 2 | Filtered eyebrow, toolbar, pager | Eyebrow becomes "Filtered browse". The toolbar noun is "results". The outline button says "Prev". | Keep the locked eyebrow. Say "looks". Label the button "Previous". |
| F26 | P3 | 2 | `layout.tsx` `metadata.description` | "Discover extraordinary costumes for any occasion. Browse, book, and wear with confidence." The title "SnapCos - Premium Costume Rentals" is fine. | Write the description in the catalog voice. |
| F27 | P2 | 2 | `MobileFilters` footer | The ghost button says "Clear facets". The sheet title "Refine the floor" is in voice. The description already says size, gender, theme, and budget. | Label the button "Clear filters". |
| F28 | P3 | 10 | `FilterSidebar` price block | No hint for what the peso amount includes, or for how size and gender values were written. The category hint exists only inside the mobile dialog. | One line under "Price range". Repeat the category hint on the desktop sidebar. |
| F29 | P3 | 1 | Refetch skeletons vs `MarketplaceLoadingStage` | The suspense fallback is a live region. The in-page swap to `CostumeCardSkeleton` has no `aria-busy` and no announcement. The hero stays mounted with the previous `total`. | Mark the grid `aria-busy` while `isLoading`, and announce "Updating the catalog". |
| F30 | P3 | 4 | `.animate-fade-up` on the hero; `.hover-snap` on the empty CTA | The reduced-motion block that zeroes `.marketplace-card-grid > *` and the card hover transform does not include `fadeUp` or `.hover-snap`. The hero eyebrow, title, subtitle, and chip use `animate-fade-up` through `animate-fade-up-delay-3` (`translateY(18px)`). | Add those classes to the marketplace reduced-motion block. |

## Questions skipped

Delegated summary run. Detect CLI and live browser were not used. No ratings, screenshots, or runtime behavior are claimed beyond what these files specify.
