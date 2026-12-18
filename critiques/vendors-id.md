⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

Public house page a renter opens to decide whether to look through one vendor’s wardrobe.

- Route: `/vendors/[id]`
- Page: `apps/web/src/app/vendors/[id]/page.tsx` (`VendorPublicProfilePage`, client component)
- Chrome: `apps/web/src/app/layout.tsx` mounts `ConditionalNavbar`, which renders the storefront `Navbar` for this path. `isVendorConsolePath` matches `/vendor` and `/vendor/*` only, so `/vendors/[id]` keeps the storefront bar (logo, desktop search from `md` up, cart, account, mobile menu). `CategoryNav` returns null when `pathname !== "/"`, so the category rail is absent on this route. A `navbar-stage-line` sits on the bar.
- Read with the page: `Alert`, `Avatar`, `Skeleton`, `button` variants, `initialsFromName`, `getVendorPublicProfile` / `formatActivityStatus` / `VendorPublicProfile` / `ConversationCostumeSummary`, and the marketplace classes those states use (`.marketplace-shell`, `.marketplace-hero-glow`, `.costume-card-frame`, `.costume-card-price`, `.panel-card`).
- Detector CLI, live browser, and overlay injection were not run. Nothing below is a claimed runtime measurement.

## Design Health Score

Applicable maximum is 40. All 10 heuristics scored. Rating uses the critique bands: 36–40 Excellent, 28–35 Good, 20–27 Acceptable, 12–19 Poor, 0–11 Critical.

| # | Heuristic | Score | Next point |
|---|-----------|-------|------------|
| 1 | Visibility of system status | 2 | F2, F5 → 3. Activity text renders only while `is_online` is true, and the loading shell is `aria-hidden` with no status text. |
| 2 | Match between system and real world | 2 | F3, F13 → 3. One noun for the wardrobe, and a house name that does not fall back to “Vendor”. |
| 3 | User control and freedom | 2 | F1, F7 → 3. The error and empty paths get an in-page exit; the error path gets a control that refetches. |
| 4 | Consistency and standards | 2 | F4, F5 → 3. The tile’s name/price structure and the skeleton’s frame match the catalog card. |
| 5 | Error prevention | 3 | F4, F16 → 4. A non-price `price_or_status` is not dressed as a price, and a bad id is not described as a missing house. |
| 6 | Recognition rather than recall | 2 | F2, F4, F14 → 3. Last active stays on screen, the price stays in the link name, and a missing photo is labeled. |
| 7 | Flexibility and efficiency | 2 | F17 → 3. A long wardrobe can be narrowed without adding chrome to a short one. |
| 8 | Aesthetic and minimalist design | 3 | F3, F10, F11 → 4. One section label, an eyebrow that can be read, and presence in the coral/gold palette. |
| 9 | Error recovery | 2 | F1, F7 → 3. Retry on the failed load, and a next step when the wardrobe is empty. Not-found already offers an exit. |
| 10 | Help and documentation | 1 | F19 → 2. One in-context line that tells a renter to open a look for dates and reservation. |
| **Total** | | **21/40** | **Acceptable** (52%, band 20–27). Significant improvements needed before a renter can judge a house with confidence. |

Cognitive load on the ready view: 3 checklist failures, moderate. Identity and wardrobe are grouped, and the decision is “which look to open.” The failures are an uncapped costume list (F17), context the renter must remember from the catalog (category, dates, and, for assistive tech, the price — F4, F2), and no progressive disclosure (full bio, every costume, no in-house search).

## Design specificity

Partly authored. The shell is SnapCos storefront; the words on the ready header could sit on a generic vendor profile.

The ready page uses `.marketplace-shell` (coral and gold radial washes), `.marketplace-hero-glow`, `.costume-card-frame`, and solid `text-primary` prices. Not-found and empty copy use “house” and “SnapCos”. That is the brand. The ready header does not use the locked storefront voice (`THE CATALOG · FRONT OF HOUSE` / `Snap Into Character`) or the vendor-console voice (`HOUSE`, `Looks on the floor`). It introduces a third set: “Vendor house”, “Wardrobe”, “Available costumes”, and a count in “looks”.

Typography on this route comes from the root layout: Fraunces as `--font-display`, Plus Jakarta Sans as `--font-sans`. Design context names Host Grotesk and Source Sans 3. This page correctly uses `font-display` for the house name, prices, and costume names; the face those tokens load is the layout’s, not the brief’s.

Color: coral on the eyebrow and price is on brief. The online mark is `bg-emerald-500`, outside coral/gold/curtain. The only in-page button (`ProfileNotFound`) uses `buttonVariants({ variant: "outline" })`, whose default size is `h-8`. Design context asks for coral on primary actions.

Deterministic scan: skipped with the detector CLI. Visual overlay: none; no browser was opened.

Checked on this file:

- Side-stripe borders: no `border-left` or `border-right` wider than 1px in the page, in `Alert`, or on the empty panel. The empty state uses `.panel-card`, whose `::before` is a full-width 2px top hairline. That is a top rule, not the banned side stripe.
- Gradient text: no `background-clip: text`. `costume.price_or_status` is solid `text-primary`. `.costume-card-frame::after` is a coral-to-gold bar under the image on hover. `.navbar-stage-line` is a bar on the navbar. Neither is text fill.

## Overall impression

A renter who gets a public profile can read a house name, an optional bio, and a 3/4 costume grid inside the real storefront navbar. The four-way status (`loading` | `ready` | `notfound` | `error`) is explicit, and a bad id never hits the network. The page is thin at the moment of choice. `last_active_at` is on `VendorPublicProfile`, and `formatActivityStatus` already returns “Offline” and “Last active …”, but the JSX prints that string only when `is_online` is true, so the only activity sentence this file can show is “Active now”. A failed load says “Please try again” and offers no control. An empty wardrobe keeps the heading “Available costumes”.

The single biggest opportunity is to make the ready header answer “is this house worth opening?” with the activity data already fetched, and to give the error and empty branches the same exit the not-found branch already has.

## What's working

- The fetch is gated. Non-finite and non-positive ids set `notfound` before `getVendorPublicProfile`. A thrown `ApiError` with status 404 uses that same branch; every other failure uses the destructive alert. The effect cancels in-flight updates on cleanup.
- Costume links are constrained. `costumeHref` accepts `detail_url` only when it matches `/costumes/` plus digits, and otherwise uses `/costumes/${costume.id}`. The grid shows the fields the summary type actually has (image, `price_or_status`, name). There is no fabricated rating, sold count, or discount.
- The happy-path frame is the catalog’s. Tiles use `aspect-[3/4]`, `.costume-card-frame`, lazy images, and `line-clamp-2` names. Stagger on `.marketplace-card-grid` and the frame’s hover `translateY` are both cleared under `prefers-reduced-motion` in `globals.css`. Not-found copy is plain and specific: “This house isn't on SnapCos, or it isn't public yet,” with a “Back to marketplace” link.

## Priority issues

### F2 · P1 — A house that is offline shows no activity at all

**What:** In the ready header, the emerald dot and `{formatActivityStatus(profile)}` are both inside `profile.is_online`. `formatActivityStatus` returns “Active now” when `is_online` is true, so that is the only activity sentence this branch can render. `last_active_at` is on the profile and is unused here.

**Why:** A renter choosing a house cannot tell a quiet house from a payload with no presence. The trust decision the page is for has no last-active evidence except a live “Active now”.

**Fix:** Render `formatActivityStatus(profile)` whenever `is_online` is true or `last_active_at` is non-empty, and give that sentence the presence meaning (the dot can stay decorative). Drop the gate that hides “Offline” and “Last active …”.

### F1 · P1 — “Please try again” has nothing to press

**What:** The error return (`status === "error" || !profile`) is a destructive `Alert`: title “Could not load profile”, description “Please try again in a moment.” There is no button, no link, and no breadcrumb. The effect depends on `[id]`, so the same id will not refetch. Not-found, directly above it, has a Home crumb and “Back to marketplace”.

**Why:** The copy names a retry the component does not implement. Leaving requires the navbar or a manual reload. A renter who hit a blip loses the house they were trying to judge.

**Fix:** Reuse the not-found stack (crumb, alert, exit link) and add a coral button that sets `loading` and calls `getVendorPublicProfile(id)` again. Keep `role="alert"` from the shared `Alert`.

### F3 · P2 — The wardrobe is four different nouns, and the empty heading still says Available

**What:** Ready copy uses “Vendor house” (10px, tracking `0.28em`), “Wardrobe”, “Available costumes”, and `{n} look` / `{n} looks`. The empty panel then says “No public listings yet” and “hasn't published costumes”. The `h2` “Available costumes” stays up when `costumes.length === 0`.

**Why:** A first-time renter has to translate vendor, house, wardrobe, costumes, looks, and listings before the grid is obviously the thing to rent. The empty heading contradicts the sentence under it.

**Fix:** One register on the ready view. Eyebrow `HOUSE`, section title `Looks from this house`, count in “looks”. When the array is empty, change or remove the “Available” heading so it does not promise stock.

### F4 · P2 — The tile’s accessible name drops the price, and every status string is styled as a price

**What:** `VendorCostumeTile` wraps the image, `price_or_status`, and name in one `Link` with `aria-label={costume.name}`. That label replaces the descendants, so `price_or_status` is omitted from the accessible name. The same string is always `.costume-card-price`, `font-display`, `text-lg`, `text-primary`. `ConversationCostumeSummary.price_or_status` is a single string; the catalog `CostumeCard` splits a peso amount from a period label and keeps the price outside the image link’s `aria-label`.

**Why:** A renter comparing looks by price cannot hear the price. A status string in that field, which the type allows, still reads as the coral price.

**Fix:** Put `aria-label={`${costume.name}, ${costume.price_or_status}`}` on the link, or move the price outside the named link the way `CostumeCard` does. If the product can tell a status from a price, do not use `.costume-card-price` for the status.

### F5 · P2 — Loading is a silent skeleton that does not match the ready frame

**What:** `ProfileSkeleton` sets `aria-hidden="true"` on the whole shell. There is no visible “Loading” text and no `role="status"`. It always paints a bio-height bar (`h-16`) and six image blocks with `rounded-none`. Ready images use `.costume-card-frame` (`border-radius: 0.75rem`, border). The skeleton also omits the “Wardrobe / Available costumes” row that the ready view inserts above the grid. `CostumeCardSkeleton` already uses `.costume-card-frame` and `.costume-loading-shimmer`; this page uses pulse blocks instead.

**Why:** Assistive tech gets no loading state. Sighted renters get a placeholder body and six square-corner frames that the ready layout does not repeat, including when the house has no bio and no costumes.

**Fix:** Mark the shell `aria-busy` and include a text status that is not `aria-hidden`. Build the six frames with `.costume-card-frame`. Match the ready header’s text rows so the swap does not insert a new band.

## Persona red flags for a renter choosing a house

The design-context users are house owners. This route’s actor is a renter deciding whether to open this house’s looks. Red flags below are that walk-through. Navbar facts are from source: category pills are not rendered here; desktop search is `hidden` below `md` and the mobile menu has its own search form.

**Jordan, first visit.** The first readable words are a 10px “Vendor house”, then the business name. Nothing says that the next step is to open a look for dates and price. “Wardrobe”, “Available costumes”, and “looks” compete (F3). If both `business_name` and `name` are blank, the `h1` is the literal string “Vendor” (F13). An empty house still headlines “Available costumes” and then says there are no listings, with no link onward (F7). A failed load says to try again and provides no control (F1).

**Casey, phone, one hand.** The costume tile is the primary target and it is a full card, so the happy path has a large hit area. The only recovery control in this file is the not-found “Back to marketplace” link: outline, default `h-8` (32px), placed under the alert at the top of a `.marketplace-shell` that is `min-height: 100vh` beneath the navbar (F7, F20). The error state has no hit target in the page body (F1). Search on a narrow screen is inside the menu, not beside the house name.

**Sam, keyboard and screen reader.** Ready state has an `h1` and an `h2`. Error and not-found have neither; `AlertTitle` is a `div`. The shared `Alert` does set `role="alert"`, so those two branches have an alert hook the loading branch lacks (F5). The costume link’s `aria-label` is only the name, so the price is not part of the name (F4). The online dot is `aria-hidden`, and offline copy is not rendered, so absence of presence is silent (F2). `AvatarImage` uses `alt=""`; on the ready view the house name is in the `h1`, so the portrait is decorative there. The missing-photo state is an `ImageIcon` at `text-muted-foreground/20` with no text, inside that same name-only link (F14).

**Riley, edges.** `/vendors/foo` and `/vendors/0` skip the request and show the same “isn't on SnapCos, or it isn't public yet” alert as a 404 (F16). Any other `ApiError` collapses to one sentence and will not refetch until `id` changes (F1). The skeleton always includes a bio block and six tiles, including for a profile that later has neither (F5). Costume names use `line-clamp-2`; `profile.bio` is only `trim()` plus `max-w-2xl`, so a long bio has no clamp (F15). Every `price_or_status` string gets price styling (F4).

## All findings

20 findings. P0: 0. P1: 2. P2: 6. P3: 12.

| ID | P | H | Where | What | Fix |
|----|---|---|------|------|-----|
| F1 | P1 | 9 | Error return in `VendorPublicProfilePage` | “Could not load profile / Please try again in a moment.” No retry, link, or crumb. Effect deps are `[id]` only. | Add a coral refetch button and the not-found exit (Home crumb, “Back to marketplace”). |
| F2 | P1 | 1 | Ready header, `profile.is_online` gates | Dot and `formatActivityStatus` render only when online, so “Offline” and “Last active …” never appear. `last_active_at` is unused. | Always show the helper’s sentence when online or `last_active_at` is set. |
| F3 | P2 | 2 | Eyebrows, wardrobe header, empty panel | “Vendor house”, “Wardrobe”, “Available costumes”, “looks”, “listings”, and “costumes” share one block. `h2` still says Available when the list is empty. | Use `HOUSE` and “looks” only. Retitle the empty section so it does not say Available. |
| F4 | P2 | 6 | `VendorCostumeTile` link | `aria-label={costume.name}` drops `price_or_status` from the accessible name. Every value uses `.costume-card-price`. | Include the price string in the name, or place it outside the labeled link. Style a status differently from a price. |
| F5 | P2 | 1 | `ProfileSkeleton` | Whole shell is `aria-hidden`. Always six `rounded-none` blocks and a bio bar. Ready frames are `.costume-card-frame` with a wardrobe heading the skeleton skips. | `aria-busy` plus visible status text. Skeleton frames use `.costume-card-frame` and the same heading row. |
| F6 | P3 | 3 | Ready header; `ProfileNotFound` crumb; error return | Ready and error have no breadcrumb. Not-found’s crumb is a single Home link, with no current-page item and no `h1`. `AlertTitle` is a `div`. | Add Catalog / house-name on ready and error. Give not-found and error a real heading. |
| F7 | P2 | 3 | Empty panel; not-found `Link` | Empty copy has no onward action. The only page CTA is outline, default `h-8`, on not-found. `.panel-card:hover` still applies a coral shadow to the static empty panel. | Coral “Back to marketplace” on empty and not-found, at least 44px tall. Keep the empty message off the hover-shadow card, or drop the hover. |
| F8 | P3 | 1 | Page module; `layout.tsx` metadata | This client page sets no title. The layout default is “SnapCos - Premium Costume Rentals” for every state, including not-found. | Set the document title from `displayName` when ready, and a distinct not-found title. |
| F9 | P3 | 4 | Tile `img` classes; `globals.css` reduced-motion block | The image uses `duration-500` and `group-hover:scale-[1.03]`. The reduced-motion block clears the frame’s `translateY` and the grid stagger, and leaves the image scale in place. | Clear the image scale in that same `prefers-reduced-motion` block. |
| F10 | P3 | 8 | “Vendor house” and “Wardrobe” eyebrows | Both are `text-[10px]` with wide uppercase tracking. | Use the existing `.section-eyebrow` size (`text-xs`) so the label is readable. |
| F11 | P3 | 8 | Online dot on the avatar | `size-3.5` `bg-emerald-500`, `aria-hidden`. Brand presence elsewhere is coral and gold. | Use a brand token for the dot. Keep the text status as the meaningful signal (F2). |
| F12 | P2 | 7 | Ready return | The page has `profile.id` and imports the conversations module, and it never offers a house-scoped action. `openConversation` is unused. Navbar Messages is general. | Add “Message this house” that calls `openConversation({ as: "renter", vendor_user_id: profile.id })`, with a sign-in redirect when logged out. This file does not show whether `MessengerDock` can already target this id. |
| F13 | P3 | 2 | `displayName` | Blank `business_name` and `name` become the `h1` “Vendor”. | Fall back to “This house” or the route id, and keep “Vendor” out of the title. |
| F14 | P3 | 6 | Tile placeholder | Missing `primary_image` renders `ImageIcon` at `text-muted-foreground/20` and no words. | Add a short “No photo” label inside the frame. |
| F15 | P3 | 8 | Bio paragraph | Names are `line-clamp-2`. Bio is `trim()` and `max-w-2xl` only. | Clamp the bio and disclose the rest. |
| F16 | P3 | 9 | `notfound` before fetch | A non-numeric or non-positive id uses the same alert as a 404. | Use a distinct “That link isn’t a house” title for the local guard. |
| F17 | P2 | 7 | `profile.costumes.map` | The full array is rendered in payload order. No search, sort, or paging in this file. Navbar search is the catalog, not this house. | When the list is long, add a house-scoped search or sort. Leave a short list as the plain grid. |
| F18 | P3 | 4 | `layout.tsx` font loaders; `font-display` on this page | Display and UI faces are Fraunces and Plus Jakarta Sans. Design context specifies Host Grotesk and Source Sans 3. | Change the root font loaders if the brief is still the target. Do not add a second pair on this page only. |
| F19 | P3 | 10 | Ready header, under the bio | No line tells the renter to open a look for dates and reservation. Edge alerts explain themselves; the main task does not. | Add one sentence under the house name: open a look to check dates and reserve. |
| F20 | P3 | 8 | `.marketplace-shell` on error, not-found, and empty | The class sets `min-height: 100vh` while the navbar is a sibling above the page. A single alert still occupies a full viewport of shell under the bar. | Size the shell to the space below the navbar so short states sit as a composed block. |

## Questions

Questions skipped: delegated summary run.
