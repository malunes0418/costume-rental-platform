⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/wishlist`
- **Page:** `apps/web/src/app/wishlist/page.tsx` (client component; no `wishlist/layout.tsx`, so no route title)
- **Shell:** `apps/web/src/app/layout.tsx` wraps the page in `ThemeProvider`, `AuthProvider`, `CartProvider`, `ConditionalNavbar`, a top-right Sonner toaster, and `MessengerDock`
- **Navbar:** `apps/web/src/components/Navbar.tsx` via `ConditionalNavbar` (storefront chrome; hidden on admin, vendor, login, register). `CategoryNav` returns null when `pathname !== "/"`
- **Read one import deep:** `WishlistHero`, `WishlistSidebar`, `CostumeCard` (plus `CostumeCardSkeleton` and `WishlistButton`), `ResultsToolbar`
- **Context:** `.impeccable.md` storefront lock (catalog hero, filter sidebar, results toolbar, chips, dense `CostumeCard` grid, coral primary, real card data only) and the account sibling at `/reservations`
- **Method:** Source only. Detector CLI and a live browser were not run. Nothing below is a claimed runtime observation.

States checked in source: auth still loading, logged out, admin, first-load failure, true empty list, and a list with costumes.

## Design Health Score

Applicable max is 40. No heuristic is `n/a` (this is a task surface: reopen saved looks and choose one to reserve).

| # | Heuristic | Score | Key issue | Findings that earn the next point |
|---|-----------|------:|-----------|-------------------------------------|
| 1 | Visibility of system status | 2 | Auth bootstrap and a failed wishlist fetch share surfaces that mean something else (logged-out gate, empty rack). Loading is skeletons only. | F1, F2 → 3 |
| 2 | Match between system and real world | 3 | Dressing-room copy is in voice. The toolbar still says "results", and the hero's compare line is not backed by rental facts on the card. | F6, F7 → 4 |
| 3 | User control and freedom | 2 | Leave, log in with `next`, and unheart-with-revert exist. A successful remove has no undo, and a failed first load offers the empty-rack exit. | F1, F16 → 3 |
| 4 | Consistency and standards | 2 | Account shell, chips, and `CostumeCard` match the house. Toolbar noun, compact grid, skeleton shape, and root fonts diverge from the catalog lock. | F6, F8 → 3 |
| 5 | Error prevention | 2 | Own listings and admins are blocked. A missed toast makes a transport failure look like a cleared rack; costume-less rows disappear. | F1, F13 → 3 |
| 6 | Recognition rather than recall | 2 | Image, price, name, and category · size · theme are on the card. Dates, availability, and house are not. View toggles are unnamed icons. Wishlist is not marked current in the navbar. | F7, F9, F15 → 3 |
| 7 | Flexibility and efficiency of use | 2 | Grid/list is a real second view and the controls are native buttons. Sort is a no-op, view is memory-only, and there is no bulk unsave. | F4, F6 → 3 |
| 8 | Aesthetic and minimalist design | 2 | The rack is the main column. Empty state tells the same story three times, and a populated rail still teaches the whole ritual. | F3, F14 → 3 |
| 9 | Error recovery | 1 | The only load failure UI is a toast. The page then renders the empty rack, whose action is "Browse costumes". | F1 → 2 |
| 10 | Help and documentation | 2 | The rail is task-shaped (spot, heart, snap in). The empty tip points at a list toggle that is not mounted. | F4, F3 → 3 |
| **Total** | | **20/40** | **Acceptable** (50%). Significant improvements before a returning renter can trust the rack. | |

Band source: Impeccable critique score table (20–27 Acceptable, 12–19 Poor). 20/40 is the floor of Acceptable.

**Cognitive load:** 5 of 8 checklist items fail (single focus, one decision at a time, ≤4 choices at the "what next" point, working memory, progressive disclosure). Chunking, grouping, and the hero/price hierarchy pass. That is high extraneous load. The intrinsic job (pick a saved look) is simple; the rail, the false empty, and the missing rental facts add the waste.

## Design specificity against the storefront catalog language

The page is authored for SnapCos, as an account dressing room rather than as a second catalog floor.

What matches the lock:

- Coral primary buttons (`buttonVariants` default is `bg-primary`), gold-soft and coral-soft stat chips, `font-display` titles, uppercase tracked eyebrows, `rounded-2xl` hero, `panel-card` rail.
- Hero structure copies `MarketplaceHero`'s section pattern and `ReservationsHero`: eyebrow, display title, one lede, real counts. Eyebrow is `Your account · Dressing room`. Reservations uses `Your account · Backstage`.
- `CostumeCard` shows only stored fields: primary image, `getCostumePricingSummary` amount (`per day` or `package / N days`), name, and `displayCategory` · size · theme. No rating, sold count, or struck discount is rendered. Hero counts are `costumes.length` and the set of non-empty `costume.category` values.
- Shell class `account-page-shell` is the same wash family as `marketplace-shell` (coral and gold radial on a muted mix), shared with `reservations-shell`, at `max-w-[1200px]`.

Where it slips off the catalog language:

- Catalog browse is a full-bleed hero (`THE CATALOG · FRONT OF HOUSE` / `Snap Into Character`), `marketplace-content` at `max-w-[1400px]`, `FilterSidebar`, `FilterChips`, and a `ResultsToolbar` whose sort writes the query string. Wishlist keeps the toolbar component, sets `showSort={false}`, passes `sort="_newest"` and `onSortChange={() => {}}`, and still labels the count `result` / `results`.
- Catalog grid is `minmax(220px, 1fr)` and a non-compact card (`aspect-[3/4]`, coral view arrow). Wishlist grid is `minmax(200px, 1fr)` with `compact`, so `aspect-[4/5]`, a `size-7` heart, and no view arrow.
- The right column is a notes rail (`Dressing room · Notes`), not filters. That fits an account page. It does not fit the storefront sentence "filter sidebar, results toolbar, filter chips, dense card grid."
- `layout.tsx` loads Fraunces as `--font-display` and Plus Jakarta Sans as `--font-sans`. The lock names Host Grotesk and Source Sans 3. The catalog inherits the same stack, so this is storefront-wide drift visible on `/wishlist`, not a wishlist-only font choice.
- The title on the populated page is the plain word `Wishlist`. The theatrical line is the eyebrow and the empty-state `Empty rack`, not a catalog-style headline.

**Verdict:** A returning renter can tell this is the SnapCos dressing room. They cannot tell the rack is the same floor as the catalog, because the shared toolbar still speaks search ("results") and the cards withhold the facts the catalog expects you to compare before you reserve.

Detector counts and overlay injection: not run (degraded single-context pass).

## Overall impression

The success path is a real house page: a dressing-room hero with honest counts, the shared costume card, and a rail that knows the words "look" and "snap in." The failure path and the return visit are weaker than that success path. A first `GET /api/wishlist` failure toasts and then paints `Nothing saved yet`. While `useAuth` is still resolving, `user` is null and the render returns the logged-out gate, so a saved session has a source path through `Dressing room pass required` before any skeleton. Once looks are on the rack, the strongest button in the rail is still `Browse costumes`, and the hero's promise to compare styles is a price and a three-part meta line.

The single biggest opportunity is to make the rack tell the truth about its own state (loading auth, loaded, empty, failed) and to put rental facts on the card so the returner can choose a look without opening every one.

## What's working

- **Real data on the cards.** `CostumeCard` renders the primary image (or an image-less frame), the pricing summary from stored `base_price_per_day` or `package_price` / `package_included_days`, the costume name, and category · size · theme. Wishlist does not pass `statusLabel`. It also does not invent social proof. `savedCount` and `categoryCount` are computed from the costumes that remain after nulls are dropped.
- **A true empty rack has a next step in the house voice.** With `user` set, `isLoading` false, and `costumes.length === 0`, the main column shows eyebrow `Empty rack`, title `Nothing saved yet`, the heart instruction, and a coral `Browse costumes` link to `/`. The hero still mounts and shows `Saved looks` as 0. The category chip is omitted when the count is 0.
- **Unheart does not lie about the network.** `WishlistButton` updates optimistically, calls `removeWishlist`, and only then `onSavedChange(false)`. The page filters that id out. A thrown request restores `saved` and toasts `Could not update wishlist. Try again.` The logged-out gate, after auth has actually resolved to no user, links to `/login?next=/wishlist`.

## Priority issues

### F1 — P1 — A failed load uses the empty rack

- **What:** `myWishlist()` failure toasts `e.message` for an `ApiError`, or `Failed to load wishlist`, then `setIsLoading(false)`. There is no error flag. On a first visit `items` is still `[]`, so the main column renders `Empty rack` / `Nothing saved yet` / `Browse costumes`. The catalog page keeps an inline destructive `Alert` separate from its empty stage.
- **Why:** A renter who misses the top-right toast is told the shortlist is empty and is invited to leave. That is the wrong recovery for a transport or auth failure, and it is how a cleared rack would look.
- **Fix:** Store a load error distinct from an empty array. Render an inline alert with the message and a retry that calls `myWishlist()` again. Keep `Empty rack` for a successful empty array only.

### F2 — P1 — A returning session paints the logged-out gate first

- **What:** `AuthProvider` starts `user` at null and `isLoading` at true until `/api/auth/me` settles. The fetch effect bails while `isAuthLoading` is true. The render does not: `if (!user)` returns `AccountGate` (`Dressing room pass required`, `Log in to continue`) before the admin check and before the skeleton shell.
- **Why:** The gate's button navigates to `/login?next=/wishlist`. A renter with a live cookie who acts on that first paint is sent to log in again. The page already has a skeleton hero; it is unreachable until `user` is non-null.
- **Fix:** While `isAuthLoading` is true, render the wishlist skeleton shell (hero, card grid, rail) and do not render `AccountGate`. Show the gate only after auth has resolved with `user === null`.

### F7 — P1 — The compare promise is not on the card

- **What:** The hero lede says the renter can compare styles and reserve when the character clicks. Each card shows image, peso amount, unit label, name, and category · size · theme. `listUserWishlist` includes `Costume` and `CostumeImage` only (no `owner` / `VendorProfile`). The page never reads cart or availability. Dates and house sit on the costume detail and on `/reservations` (`Pay by house`).
- **Why:** The returner's decision is "which saved look can I book, from which house." That decision requires opening every costume. List view repeats the same three meta fields in a row; it does not add the missing facts.
- **Fix:** On each saved card, show the house name (include the vendor on the wishlist query) and a short availability or "check dates" line that deep-links to that costume's booking panel. Drop "compare styles" from the lede until those facts are on the rack.

### F3 — P2 — The populated rail's primary action leaves the rack

- **What:** `WishlistSidebar` always renders the three steps (Spot a look, Heart it, Snap in) and a full-width default (coral) `Browse costumes` link. When `savedCount > 0` it adds an outline `Go to reservations` under copy that says to open a costume, then finish checkout from Reservations. The page does not read `useCart`, so the rail cannot say whether a house payment is waiting. Reservations names that job `Pay by house` once a cart exists.
- **Why:** A renter who already hearted looks is coached through steps they finished. The strongest control in the sticky rail exits to `/`. The secondary control jumps to a cart this page never describes.
- **Fix:** When `savedCount > 0`, drop the three steps (keep them on the empty rack). Make the rail's primary button the next rental act in the words the cart uses (`Pay by house` when the cart has items, otherwise a prompt to open a saved look). Leave `Browse costumes` as outline.

### F4 — P2 — The empty tip describes a control that is not on the page

- **What:** The empty branch of the sidebar says `Use list view to compare metadata side by side before you reserve.` `ResultsToolbar` mounts only when `!isLoading && costumes.length > 0`. View mode is `useState("grid")` and is not written to the URL (the catalog writes `view` into the query string). The toggle buttons are `size-8` icons with `aria-pressed` and no accessible name; the group label is `View mode`.
- **Why:** The only moment the tip renders is the moment list view cannot be turned on. After a refresh, a renter who found list view is back on the compact grid.
- **Fix:** Delete the tip, or mount the view toggle in the empty state only if it does something. Persist `view` the way the catalog does. Give each toggle a visible or `aria-label` name (`Grid`, `List`).

## Persona red flags for a renter returning to saved looks

Persona used: a renter coming back to looks they already hearted, ready to choose one and reserve. `.impeccable.md` Users describes vendors; this surface is the storefront account. Red flags below are from this route's source, not a second invented biography.

- **The door looks locked.** First render with `user === null` is `Dressing room pass required` / `Log in to continue`, including the interval before `/api/auth/me` returns the session (F2).
- **A failed refresh looks like they lost the rack.** First-load failure and a genuinely empty list share `Nothing saved yet` and `Browse costumes` (F1).
- **Looks can vanish without a sentence.** `costumes` drops any `WishlistItem` whose `Costume` is missing. The include is not `required: true`, and there is no "no longer on the floor" row. `savedCount` shrinks by the same filter (F13).
- **They still cannot compare the rental.** No dates, availability, or house on the card. The hero says they can compare styles (F7). List view does not add fields.
- **The rail sends them away.** Coral `Browse costumes` stays primary after they have saves. `Go to reservations` does not say `Pay by house` and does not know if the cart is empty (F3).
- **Removing a look is a small target with no undo.** Compact heart is `size-7` with `aria-label` `Remove from wishlist`. Success toasts `Removed from wishlist.` and the card leaves. The toast has no action to put it back (F16).
- **The way back is a menu.** Desktop Wishlist is a dropdown row; mobile Wishlist is a drawer row. Neither sets `aria-current`. The category rail is absent off `/`, so the header does not show that this is the dressing room (F9).
- **Order is not a tool they can use.** The toolbar count is `N results`. Sort is hidden and wired to a no-op. `listUserWishlist` sets no `order`. They cannot put the rack in recently-saved or price order from this page (F6).

## All findings

| ID | Sev | Heuristics | Location | What | Fix |
|----|-----|------------|----------|------|-----|
| F1 | P1 | 1, 5, 9 | `apps/web/src/app/wishlist/page.tsx` fetch `catch` / empty branch | Failed `myWishlist()` only toasts, then the empty rack renders on a first load because `items` stays `[]`. Catalog uses an inline `Alert` and a separate empty stage. | Error state with the server message and a retry. Empty copy only after a successful empty array. |
| F2 | P1 | 1, 3 | `page.tsx` `if (!user)`; `apps/web/src/lib/auth.tsx` initial `user` null / `isLoading` true | The logged-out `AccountGate` renders whenever `user` is null, including while auth is still loading. The effect waits; the JSX does not. | Skeleton until `isAuthLoading` is false. Gate only for a resolved anonymous user. |
| F3 | P2 | 6, 8, 10 | `WishlistSidebar.tsx` | Populated rail keeps the 3-step lesson, a coral `Browse costumes`, and an outline `Go to reservations`. Cart state is not read. Reservations calls the cart step `Pay by house`. | Hide the lesson once there are saves. Primary rail action follows the cart. Browse becomes secondary. |
| F4 | P2 | 6, 7, 10 | `page.tsx` toolbar condition; `WishlistSidebar.tsx` tip; `ResultsToolbar.tsx` view group | Empty tip tells the renter to use list view while the toolbar is unmounted. `view` is component state, default `grid`. Toggle buttons are unnamed `size-8` icons. | Remove the tip or show a real toggle. Persist view. Name the buttons. |
| F6 | P2 | 2, 4, 7 | `page.tsx` `ResultsToolbar`; `ResultsToolbar.tsx` count label; `WishlistService.listUserWishlist` | Count copy is `result`/`results`. `showSort` is false, `sort` is `"_newest"`, `onSortChange` is a no-op. The list query sets no `order`. | Noun is `saved look`. Either sort the query (saved date, price) with a visible control, or stop passing a sort value. |
| F7 | P1 | 2, 6 | `WishlistHero.tsx` lede; `CostumeCard.tsx` meta; `WishlistService.ts` include | Hero offers compare-and-reserve. Cards show image, price, name, category · size · theme. No house, dates, or availability. Wishlist include has no owner. | Load and show house plus a dates/availability cue, and match the lede to those fields. |
| F8 | P2 | 1, 4 | `page.tsx` grid; `CostumeCard.tsx` compact vs skeleton | Loaded grid is `minmax(200px, 1fr)`, `compact`, `aspect-[4/5]`, no coral arrow. Catalog grid is `minmax(220px, 1fr)`, default card, `aspect-[3/4]`, with the arrow. `CostumeCardSkeleton` grid is always `aspect-[3/4]` and draws the arrow the compact card hides. | One card metric with the catalog. Skeleton should take `compact` and match the loaded frame. |
| F9 | P2 | 1, 6 | `Navbar.tsx` account menu, mobile drawer, `CategoryNav` | Wishlist is a dropdown item and a drawer link. No `aria-current` when `pathname` is `/wishlist`. Category rail renders only on `/`. | Mark the current account link. On this route, a dressing-room crumb or a current-state label in the bar. |
| F13 | P2 | 5, 9 | `page.tsx` `costumes` filter; `WishlistService.ts` include | Items with a missing `Costume` are removed from the grid and from both counts. No unavailable row. Include is not `required: true`. | Keep the row. Label it unavailable and offer remove. |
| F14 | P2 | 8 | `page.tsx` empty panel; `WishlistHero.tsx`; `WishlistSidebar.tsx` | Empty success shows the hero lede, the empty panel (heart, `Empty rack`, browse), and the rail (shortlist copy, three steps, browse, list-view tip). Two coral `Browse costumes` links go to `/`. | One empty story in the main column. Rail keeps a single browse link and the three steps. |
| F15 | P2 | 6 | `ResultsToolbar.tsx` view buttons; `CostumeCard.tsx` compact `WishlistButton` | View buttons have no name beyond the group label. Compact heart uses `size-7` (the `sm` branch). Catalog non-compact heart uses `size-9`. | Text or `aria-label` on Grid and List. Heart control at the catalog `md` size on this rack. |
| F16 | P2 | 3, 5 | `WishlistButton.tsx`; `page.tsx` `handleWishlistChange` | Successful remove toasts `Removed from wishlist.` with no action, then the card is filtered out. Revert exists only when the DELETE throws. | Toast action that calls `addWishlist` and restores the item, or an inline undo on the rack. |
| F18 | P3 | 1, 10 | `page.tsx` loading branches | Skeletons stand in for hero, cards, and rail. There is no `aria-busy` region and no sr-only loading name. `MarketplaceLoadingStage` includes `Loading marketplace`. | Name the loading region `Loading wishlist`. |
| F19 | P3 | 4 | `page.tsx` shell; `globals.css` `.account-page-shell`; `app/page.tsx` catalog | Shortlist uses the 1200px account shell and an in-card hero. Catalog uses `marketplace-shell`, a full-bleed browse hero, and 1400px content. Reservations uses this same account shell, so the split is shared with the cart. | Keep the account shell. Align toolbar noun, card density, and error alert with the catalog. |
| F10 | P3 | 2, 4 | `page.tsx` `AccountGate` vs `WishlistHero.tsx` | Gate description says `favourite costumes`. Hero says `favorites`. | One spelling, `favorites`, in both. |
| F11 | P3 | 1 | `app/wishlist/page.tsx` (no layout); `app/layout.tsx` metadata | The page is a client component and exports no title. Root default is `SnapCos - Premium Costume Rentals`. The template `%s \| SnapCos` never receives a segment title. | A small server `layout.tsx` with title `Wishlist`. |
| F12 | P3 | 4 | `app/layout.tsx` | Display font is Fraunces and body is Plus Jakarta Sans. The lock specifies Host Grotesk and Source Sans 3. Catalog shares this stack. | Load the locked pair on the root layout so `/` and `/wishlist` match. |
| F20 | P3 | 2, 5 | `page.tsx` card props; `WishlistService.listUserWishlist` | `statusLabel` is never passed, and the query does not filter `Costume.status`. A non-active saved costume uses the same card as a live listing. | Badge or quiet the card when status is not active, and say whether it can still be reserved. |
| F21 | P3 | 6 | `WishlistHero.tsx` summary `role="list"` | The wrapper is `role="list"` and `StatChip` is a plain `div` without `role="listitem"`. | `role="listitem"` on each chip, or drop `role="list"`. |
| F22 | P3 | 8 | `WishlistHero.tsx`, `page.tsx` `animate-fade-up*` | Those classes animate at 400ms. `prefers-reduced-motion` disables `.marketplace-card-grid > *` and several other motions. It does not mention `.animate-fade-up`. Wishlist's grid is not `marketplace-card-grid`. | Disable `.animate-fade-up` and its delays under reduced motion. |
| F23 | P3 | 4 | `WishlistSidebar.tsx` `sticky top-24`; catalog `FilterSidebar` | The rail sticks at `top-24`. The catalog filter sticks at `calc(var(--navbar-height, 7.5rem) + 1rem)`. `--navbar-height` is `7.5rem`. This pass did not measure overlap. | Use the navbar token for the rail offset. |

No P0. The success path can show saved cards, open a costume, and remove a heart after the DELETE returns. Admin is a separate gate (`Administrators cannot use the wishlist feature`) plus `router.replace("/admin")`; that path is explicit and is not a renter defect.

## Questions skipped: delegated summary run.

No clarify-question round. Detector CLI, browser overlays, and live empty / logged-out / error passes were out of scope for this summary.
