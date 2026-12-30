# Line-up Phase 1 (Home and Search) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the new home page, results page and day search, with the fonts, logo, header, footer and costume cards every later phase uses.

**Architecture:** The API serves pictures from their own address and can filter the list by date. `/` shows `HomeLanding` when nothing is chosen and `CatalogResults` otherwise. The chosen day lives in the address as `wear` and becomes rental dates on card links.

**Tech Stack:** Express, Sequelize, MySQL 8, Next.js 16, React 19, Tailwind 4, Vitest, Playwright. No new packages.

**Spec:** `docs/superpowers/specs/2026-12-30-line-up-redesign-design.md`

---

**Status:** Done on 2026-12-30. The patches were applied one commit per task and then deleted; they remain in commit `3d2b804`.

## How to use this plan

The exact code for each task is a patch in `docs/superpowers/plans/2026-12-30-line-up-phase-1/`. It was built and tested as a trial on commit `d32823c`. Apply the patches in order from the repository root. After each one the web app type-checks and its unit tests pass.

If `git apply` reports a conflict because `main` has moved, use `git apply --3way` and resolve it by hand. The last task deletes the patches.

**Trial results, all five patches applied:** 264 backend and 28 web unit tests pass, and all 22 Playwright tests pass against a production build on MySQL 8.0. No page scrolled sideways at 390, 768 or 1440 wide.

**Use MySQL 8, not MariaDB.** MariaDB returns JSON columns as text, which crashes the costume page for signed-in renters. That is true before this plan too.

---

### Task 1: Pictures by address, line-up and day search in the API

**Patch:** `01-api.patch`

**Files:**
- Create: `apps/backend/migrations/20261230000000-add-costume-image-cutout.js`
- Create: `apps/backend/src/domain/costumeImageLinks.ts` and test: turns stored pictures into links, and links back into bytes
- Create: `apps/backend/src/utils/sizeOrder.ts` and test: S, M, L, XL instead of L, M, S, XL
- Modify: `apps/backend/src/services/costumeListWhere.ts` and test: `freeBetweenSql`
- Modify: `apps/backend/src/services/CostumeService.ts`: `lineUp`, `imageSource`, shop name in the list
- Modify: `apps/backend/src/utils/rentalDates.ts`: `parseIsoDate`
- Modify: the costume controller, routes, DTO, OpenAPI schema and `CostumeImage` model
- Modify: `apps/web/src/lib/assets.ts` and test. Must land with this task: the old code reads a short path such as `/api/costumes/images/40/photo` as base64.

**Also fixes a current bug:** filtering by minimum price alone returns `Unknown column 'Costume.comparator'`, because a lone raw SQL condition was copied key by key. The same applies to maximum price alone.

- [x] **Step 1: Apply the patch**

```bash
git apply --index docs/superpowers/plans/2026-12-30-line-up-phase-1/01-api.patch
```

- [x] **Step 2: Run the tests**

```bash
npm --workspace backend run test
```

Expected: 264 passed.

```bash
npm --workspace web run test
```

Expected: 17 passed.

- [x] **Step 3: Migrate, start the backend and check by hand**

```bash
npm --workspace backend run migrate
```

```bash
curl -s "localhost:4000/api/costumes?pageSize=12" | wc -c
```

Expected: about 10,000 bytes. Before this task it was about 4,500,000.

```bash
curl -s "localhost:4000/api/costumes?startDate=2027-02-31&endDate=2027-03-01"
```

Expected: `startDate and endDate must be valid dates`.

- [x] **Step 4: Commit**

```bash
git commit -m "feat(api): serve costume pictures by address and filter by day"
```

### Task 2: Cut-outs for the seed costumes

**Patch:** `02-seed-cutouts.patch`

**Files:**
- Create: `apps/backend/seed_scripts/cutouts/*.webp`: 19 files named by catalog slug, 1.1 MB in total
- Create: `apps/backend/seed_scripts/import-seed-cutouts.mjs`
- Modify: `apps/backend/seed_scripts/import-seed-sql.mjs`: attaches them after loading `seed.sql`, which stays as it is

- [x] **Step 1: Apply the patch**

```bash
git apply --index docs/superpowers/plans/2026-12-30-line-up-phase-1/02-seed-cutouts.patch
```

- [x] **Step 2: Load the seed.** This empties and refills the development database.

```bash
npm --workspace backend run seed:import
```

Expected: `Cut-outs attached: 19`.

- [x] **Step 3: Commit**

```bash
git commit -m "feat(seed): add cut-outs for 19 costumes"
```

### Task 3: Fonts, colour fields, real logo and footer

**Patch:** `03-foundation.patch`

**Files:**
- Modify: `apps/web/src/app/layout.tsx`: Gabarito and Figtree, footer, page grain removed, plainer page descriptions
- Modify: `apps/web/src/app/globals.css`: `--brand-cream` and `--brand-field-ink` for text and fields, home and card styles, old glows removed
- Modify: `apps/web/src/components/brand/BrandLogo.tsx`: real artwork, `tone="dark"` for surfaces that are always dark
- Delete: `apps/web/src/components/brand/BrandWordmark.tsx`
- Create: `apps/web/src/components/SiteFooter.tsx`, `apps/web/src/lib/storefrontPaths.ts`, `apps/web/src/lib/browseView.ts` and test

- [x] **Step 1: Apply the patch**

```bash
git apply --index docs/superpowers/plans/2026-12-30-line-up-phase-1/03-foundation.patch
```

- [x] **Step 2: Test and type-check**

```bash
npm --workspace web run test
```

Expected: 20 passed.

```bash
npx tsc --noEmit -p apps/web
```

Expected: no output.

- [x] **Step 3: Look at the logo** in the header, sign-in page, shop console and admin, in light and dark. It should be the real artwork every time.

- [x] **Step 4: Commit**

```bash
git commit -m "feat(web): new type, colour fields, real logo and footer"
```

### Task 4: Costume card

**Patch:** `04-costume-card.patch`

**Files:**
- Create: `apps/web/src/lib/wearDate.ts` and test: day to rental dates, formatting, earliest day
- Create: `apps/web/src/lib/costumeField.ts`: a steady field colour per costume
- Modify: `apps/web/src/lib/costumes.ts`: `cutout_url`, `startDate`, `endDate`, `listLineUp`
- Modify: `apps/web/src/components/CostumeCard.tsx`: cut-out or photo, three-day price, shop name, `wear` carried to the link
- Modify: shop dashboard and inventory (`priceShown="rate"`), public shop page grid

- [x] **Step 1: Apply the patch**

```bash
git apply --index docs/superpowers/plans/2026-12-30-line-up-phase-1/04-costume-card.patch
```

- [x] **Step 2: Test**

```bash
npm --workspace web run test
```

Expected: 26 passed.

- [x] **Step 3: Check prices.** A renter's wishlist shows a three-day total. The shop's inventory still shows its own rate.

- [x] **Step 4: Commit**

```bash
git commit -m "feat(web): costume cards with cut-outs and three-day prices"
```

### Task 5: Home, results and search

**Patch:** `05-home-and-search.patch`

**Files:**
- Create: `apps/web/src/components/home/`: `HomeLanding`, `LineUpHero`, `CostumeFinder`, `CategoryBlocks` and test, `RentalSteps`
- Create: `apps/web/src/components/marketplace/CatalogResults.tsx`: moved out of `page.tsx`, plus the day filter
- Modify: `apps/web/src/app/page.tsx`: only chooses between home and results
- Modify: `Navbar.tsx`, `CostumeSearch.tsx`, `FilterChips.tsx`, `FilterSidebar.tsx`, `ResultsToolbar.tsx`, `MarketplaceLoadingStage.tsx`
- Delete: `apps/web/src/components/marketplace/MarketplaceHero.tsx`
- Modify: `apps/web/e2e/specs/browse.spec.ts`: uses the new search form, and adds tests for the day following through to booking and for links off the home page

- [x] **Step 1: Apply the patch**

```bash
git apply --index docs/superpowers/plans/2026-12-30-line-up-phase-1/05-home-and-search.patch
```

- [x] **Step 2: Test**

```bash
npm --workspace web run test
```

Expected: 28 passed.

- [x] **Step 3: Run the end-to-end tests** with MySQL 8 running. They use their own `costume_rental_e2e` database.

```bash
npm --workspace web run test:e2e -- --trace off
```

Expected: 22 passed.

- [x] **Step 4: Look at `/`, `/?browse=all` and `/?wear=2027-02-13`** at 390, 768 and 1440 wide, in light and dark. Expect no sideways scrolling, full rows in the "New on SnapCos" grid, and no empty colour blocks.

- [x] **Step 5: Commit**

```bash
git commit -m "feat(web): line-up home page and search by day"
```

### Task 6: Finish

- [x] **Step 1: Build both apps**

```bash
npm run build
```

- [x] **Step 2: Delete the patches**

```bash
git rm -r docs/superpowers/plans/2026-12-30-line-up-phase-1
```

```bash
git commit -m "chore: remove applied line-up patches"
```

- [x] **Step 3: Push the branch and send the owner screenshots**

---

## Known limits after this phase

- The costume, bookings, sign-in and shop pages keep their old layout and wording until phases 2 to 4.
- New shop uploads show as normal photos until phase 4 makes cut-outs automatically.
- Shop inventory still receives pictures inside its response, so it stays heavy until phase 4.
- Next.js in the trial build also warned that `metadataBase` is not set, which affects link previews. It needs the site's public address.
