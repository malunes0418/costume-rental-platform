# Costume Search Autocomplete Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Navbar search live-filters the marketplace grid on `/` and shows a match dropdown on every other page, reusing `GET /api/costumes` with name/theme/category matching.

**Architecture:** Extract a pure `buildCostumeListWhere` helper (TDD) so `q` ORs across name, theme, and category without clobbering the existing “Other” category `Op.or`. The navbar uses one `CostumeSearch` for desktop and mobile: on `/` it `replace`s `?q=` after 300ms; elsewhere it fetches `listCostumes({ q, pageSize: 8 })` into `SearchSuggestions`.

**Tech Stack:** Express/Sequelize/Vitest (backend), Next.js App Router + Tailwind (web). No new endpoints. No web test runner — browser-verify the UI.

**Spec:** `docs/superpowers/specs/2026-08-31-costume-search-autocomplete-design.md`

---

## File Structure

| File | Responsibility |
|------|----------------|
| `apps/backend/src/services/costumeListWhere.ts` | Pure `escapeLike` + `buildCostumeListWhere` |
| `apps/backend/src/services/costumeListWhere.test.ts` | Where-builder unit tests |
| `apps/backend/src/services/CostumeService.ts` | Call `buildCostumeListWhere` instead of inline `where` |
| `apps/web/src/components/search/CostumeSearch.tsx` | Shared pill: debounce, marketplace vs dropdown mode, submit |
| `apps/web/src/components/search/SearchSuggestions.tsx` | Portaled listbox of costume rows |
| `apps/web/src/components/Navbar.tsx` | Replace duplicated search forms with `CostumeSearch` |

---

### Task 1: `escapeLike` and search `Op.or`

**Files:**
- Create: `apps/backend/src/services/costumeListWhere.test.ts`
- Create: `apps/backend/src/services/costumeListWhere.ts`

- [ ] **Step 1: Write the failing tests**

```typescript
import { describe, expect, it } from "vitest";
import { Op } from "sequelize";
import { buildCostumeListWhere, escapeLike } from "./costumeListWhere";

describe("escapeLike", () => {
  it("escapes percent, underscore, and backslash as literals", () => {
    expect(escapeLike("100%_off\\x")).toBe("100\\%\\_off\\\\x");
  });
});

describe("buildCostumeListWhere", () => {
  it("always restricts to active ACTIVE listings", () => {
    const where = buildCostumeListWhere({});
    expect(where).toMatchObject({ is_active: true, status: "ACTIVE" });
    expect(where[Op.or]).toBeUndefined();
  });

  it("ORs q across name, theme, and category with escaped LIKE", () => {
    const where = buildCostumeListWhere({ q: "elsa" });
    expect(where[Op.or]).toEqual([
      { name: { [Op.like]: "%elsa%" } },
      { theme: { [Op.like]: "%elsa%" } },
      { category: { [Op.like]: "%elsa%" } }
    ]);
  });

  it("trims q and skips the OR clause when blank", () => {
    const where = buildCostumeListWhere({ q: "   " });
    expect(where[Op.or]).toBeUndefined();
  });

  it("escapes LIKE wildcards inside q", () => {
    const where = buildCostumeListWhere({ q: "a%b" });
    expect(where[Op.or]).toEqual([
      { name: { [Op.like]: "%a\\%b%" } },
      { theme: { [Op.like]: "%a\\%b%" } },
      { category: { [Op.like]: "%a\\%b%" } }
    ]);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm --workspace backend run test -- src/services/costumeListWhere.test.ts`

Expected: FAIL — cannot find module `./costumeListWhere`

- [ ] **Step 3: Write minimal implementation**

```typescript
import { Op, type WhereOptions } from "sequelize";
import type { CostumeListQuery } from "../dto";
import {
  KNOWN_BROWSE_CATEGORIES,
  OTHER_CATEGORY
} from "../constants/costumeCategories";

export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function buildCostumeListWhere(query: CostumeListQuery): WhereOptions {
  const where: WhereOptions = { is_active: true, status: "ACTIVE" };
  const q = query.q?.trim();
  if (q) {
    const pattern = `%${escapeLike(q)}%`;
    Object.assign(where, {
      [Op.or]: [
        { name: { [Op.like]: pattern } },
        { theme: { [Op.like]: pattern } },
        { category: { [Op.like]: pattern } }
      ]
    });
  }
  return where;
}

// Filters other than q are added in Task 2; keep this file compiling.
void KNOWN_BROWSE_CATEGORIES;
void OTHER_CATEGORY;
```

Do **not** leave the unused-import hack. Task 2 immediately adds filter handling in the same file. For Task 1, implement only `q` + base where (no unused imports):

```typescript
import { Op, type WhereOptions } from "sequelize";
import type { CostumeListQuery } from "../dto";

export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function buildCostumeListWhere(query: CostumeListQuery): WhereOptions {
  const where: WhereOptions = { is_active: true, status: "ACTIVE" };
  const q = query.q?.trim();
  if (!q) return where;
  const pattern = `%${escapeLike(q)}%`;
  Object.assign(where, {
    [Op.or]: [
      { name: { [Op.like]: pattern } },
      { theme: { [Op.like]: pattern } },
      { category: { [Op.like]: pattern } }
    ]
  });
  return where;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm --workspace backend run test -- src/services/costumeListWhere.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/backend/src/services/costumeListWhere.ts apps/backend/src/services/costumeListWhere.test.ts
git commit -m "test: add costume list where-builder for search matching"
```

---

### Task 2: Preserve sidebar filters and Other-category OR

**Files:**
- Modify: `apps/backend/src/services/costumeListWhere.test.ts`
- Modify: `apps/backend/src/services/costumeListWhere.ts`

- [ ] **Step 1: Write the failing tests** (append to the describe block)

```typescript
  it("ANDs exact category with the q OR clause", () => {
    const where = buildCostumeListWhere({ q: "elsa", category: "Anime & Gaming" });
    expect(where).toMatchObject({ category: "Anime & Gaming" });
    expect(where[Op.or]).toHaveLength(3);
    expect(where[Op.and]).toBeUndefined();
  });

  it("combines q OR with Other-category OR via Op.and", () => {
    const where = buildCostumeListWhere({ q: "elsa", category: "Other" });
    const and = where[Op.and] as object[];
    expect(and).toHaveLength(2);
    expect(and[0][Op.or]).toHaveLength(3);
    expect(and[1][Op.or]).toHaveLength(3);
    expect(where[Op.or]).toBeUndefined();
    expect(where.category).toBeUndefined();
  });

  it("applies size, gender, theme, and ownerId as equality filters", () => {
    const where = buildCostumeListWhere({
      size: "M",
      gender: "Unisex",
      theme: "Frozen",
      ownerId: 9
    });
    expect(where).toMatchObject({
      size: "M",
      gender: "Unisex",
      theme: "Frozen",
      owner_id: 9
    });
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm --workspace backend run test -- src/services/costumeListWhere.test.ts`

Expected: FAIL — `category` / `Op.and` / `owner_id` undefined

- [ ] **Step 3: Write minimal implementation**

Replace `buildCostumeListWhere` with:

```typescript
import { Op, type WhereOptions } from "sequelize";
import type { CostumeListQuery } from "../dto";
import {
  KNOWN_BROWSE_CATEGORIES,
  OTHER_CATEGORY
} from "../constants/costumeCategories";

export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function buildCostumeListWhere(query: CostumeListQuery): WhereOptions {
  const where: WhereOptions = { is_active: true, status: "ACTIVE" };
  const andParts: WhereOptions[] = [];

  const q = query.q?.trim();
  if (q) {
    const pattern = `%${escapeLike(q)}%`;
    andParts.push({
      [Op.or]: [
        { name: { [Op.like]: pattern } },
        { theme: { [Op.like]: pattern } },
        { category: { [Op.like]: pattern } }
      ]
    });
  }

  if (query.category === OTHER_CATEGORY) {
    andParts.push({
      [Op.or]: [
        { category: OTHER_CATEGORY },
        { category: { [Op.notIn]: [...KNOWN_BROWSE_CATEGORIES] } },
        { category: { [Op.is]: null } }
      ]
    });
  } else if (query.category) {
    Object.assign(where, { category: query.category });
  }

  if (query.size) Object.assign(where, { size: query.size });
  if (query.gender) Object.assign(where, { gender: query.gender });
  if (query.theme) Object.assign(where, { theme: query.theme });
  if (query.ownerId !== undefined) Object.assign(where, { owner_id: query.ownerId });

  if (andParts.length === 1) {
    Object.assign(where, andParts[0]);
  } else if (andParts.length > 1) {
    Object.assign(where, { [Op.and]: andParts });
  }

  return where;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm --workspace backend run test -- src/services/costumeListWhere.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/backend/src/services/costumeListWhere.ts apps/backend/src/services/costumeListWhere.test.ts
git commit -m "feat: AND marketplace filters with expanded costume search"
```

---

### Task 3: Wire `CostumeService.list`

**Files:**
- Modify: `apps/backend/src/services/CostumeService.ts`

- [ ] **Step 1: Replace inline where with the helper**

In `list()`, remove the `where` construction block and use:

```typescript
import { buildCostumeListWhere } from "./costumeListWhere";
```

```typescript
async list(query: CostumeListQuery) {
  const where = buildCostumeListWhere(query);
  const { offset, limit, page, pageSize } = getPagination(query.page, query.pageSize);
  // ... existing order / findAndCountAll unchanged
}
```

Remove unused `KNOWN_BROWSE_CATEGORIES` / `OTHER_CATEGORY` imports from `CostumeService.ts` if they are no longer referenced. Keep `Op` only if still needed (it should not be).

- [ ] **Step 2: Run all backend tests**

Run: `npm --workspace backend run test`

Expected: PASS (including `costumeListWhere.test.ts`)

- [ ] **Step 3: Commit**

```bash
git add apps/backend/src/services/CostumeService.ts
git commit -m "feat: search costumes by name, theme, or category"
```

---

### Task 4: `SearchSuggestions` dropdown

**Files:**
- Create: `apps/web/src/components/search/SearchSuggestions.tsx`

Web has no test runner. Implement to the spec; browser-verify in Task 6.

- [ ] **Step 1: Create the dropdown**

```tsx
"use client";

import { createPortal } from "react-dom";
import { ImageIcon } from "@radix-ui/react-icons";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveApiAsset } from "@/lib/assets";
import type { Costume } from "@/lib/costumes";
import { getCostumePricingSummary } from "@/lib/pricing";
import { displayCategory } from "@/components/marketplace/constants";

export type SearchSuggestionsProps = {
  open: boolean;
  query: string;
  items: Costume[];
  isLoading: boolean;
  error: string | null;
  activeIndex: number;
  listboxId: string;
  menuBox: { top: number; left: number; width: number } | null;
  onHighlight: (index: number) => void;
  onSelect: (costume: Costume) => void;
};

function primaryImage(costume: Costume) {
  const imgs = costume.CostumeImages || [];
  return imgs.find((i) => i.is_primary)?.image_url || imgs[0]?.image_url || "";
}

export function SearchSuggestions({
  open,
  query,
  items,
  isLoading,
  error,
  activeIndex,
  listboxId,
  menuBox,
  onHighlight,
  onSelect,
}: SearchSuggestionsProps) {
  if (!open || !menuBox || typeof document === "undefined") return null;

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <li className="flex items-center gap-2 px-3 py-3 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Searching…
      </li>
    );
  } else if (error) {
    body = (
      <li className="px-3 py-3 text-sm text-muted-foreground">Couldn’t load matches</li>
    );
  } else if (items.length === 0) {
    body = (
      <li className="px-3 py-3 text-sm text-muted-foreground">
        No costumes match “{query}”
      </li>
    );
  } else {
    body = items.map((costume, index) => {
      const img = primaryImage(costume);
      const pricing = getCostumePricingSummary(costume);
      const meta = [displayCategory(costume), costume.theme].filter(Boolean).join(" · ");
      return (
        <li key={costume.id} role="option" aria-selected={index === activeIndex}>
          <button
            type="button"
            onMouseEnter={() => onHighlight(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelect(costume)}
            className={cn(
              "flex w-full items-center gap-3 px-3 py-2 text-left transition-colors",
              index === activeIndex ? "bg-primary/8" : "hover:bg-muted/70"
            )}
          >
            <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
              {img ? (
                <img
                  src={resolveApiAsset(img)}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <span className="flex size-full items-center justify-center text-muted-foreground/30">
                  <ImageIcon className="size-4" />
                </span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-sm font-semibold text-foreground">
                {costume.name}
              </span>
              {meta ? (
                <span className="block truncate text-xs text-muted-foreground">{meta}</span>
              ) : null}
            </span>
            <span className="shrink-0 text-xs font-semibold text-primary">
              ₱{pricing.amount.toLocaleString()}
            </span>
          </button>
        </li>
      );
    });
  }

  return createPortal(
    <ul
      id={listboxId}
      role="listbox"
      className="fixed z-[130] max-h-80 overflow-auto rounded-xl border border-border bg-card py-1 shadow-lg"
      style={{ top: menuBox.top, left: menuBox.left, width: menuBox.width }}
    >
      {body}
    </ul>,
    document.body
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/search/SearchSuggestions.tsx
git commit -m "feat: add costume search suggestion dropdown"
```

---

### Task 5: `CostumeSearch` + wire Navbar

**Files:**
- Create: `apps/web/src/components/search/CostumeSearch.tsx`
- Modify: `apps/web/src/components/Navbar.tsx`

- [ ] **Step 1: Create `CostumeSearch`**

Behavior from spec:

- Desktop: `hidden flex-1 md:flex md:max-w-xl lg:max-w-2xl`, placeholder “Search costumes, themes, characters…”, Search button
- Mobile: `flex gap-2`, Go button, `onNavigate` after submit or suggestion click
- `pathname === "/"` → no dropdown; debounce 300ms then `router.replace` current marketplace params with `q` set/removed and `page` deleted
- Other routes → debounce then `listCostumes({ q, pageSize: 8 })`; ignore stale requests via incrementing `requestId`
- Do not auto-highlight first row (`activeIndex` starts at `-1`)
- ArrowDown from `-1` goes to `0`; ArrowUp wraps; Enter with `activeIndex >= 0` selects costume; unhighlighted Enter submits
- Submit from non-marketplace: `router.push(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/")` — do not copy other page params
- Submit/flush on `/`: write URL immediately, cancel debounce
- Escape / blur closes dropdown
- Sync input from `searchParams.get("q")` when those params change

```tsx
"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MagnifyingGlassIcon as Search } from "@radix-ui/react-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listCostumes, type Costume } from "@/lib/costumes";
import { SearchSuggestions } from "./SearchSuggestions";

const DEBOUNCE_MS = 300;
const SUGGEST_PAGE_SIZE = 8;

type CostumeSearchProps = {
  variant: "desktop" | "mobile";
  onNavigate?: () => void;
};

export function CostumeSearch({ variant, onNavigate }: CostumeSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const listboxId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<number | null>(null);
  const requestIdRef = useRef(0);

  const isMarketplace = pathname === "/";
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [items, setItems] = useState<Costume[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menuBox, setMenuBox] = useState<{ top: number; left: number; width: number } | null>(null);

  useEffect(() => {
    setQ(searchParams.get("q") || "");
  }, [searchParams]);

  const updateMenuBox = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setMenuBox({ top: rect.bottom + 6, left: rect.left, width: rect.width });
  }, []);

  const applyMarketplaceQuery = useCallback(
    (value: string, replace: boolean) => {
      const params = new URLSearchParams(searchParams.toString());
      const trimmed = value.trim();
      if (trimmed) params.set("q", trimmed);
      else params.delete("q");
      params.delete("page");
      const href = params.toString() ? `/?${params.toString()}` : "/";
      if (replace) router.replace(href);
      else router.push(href);
    },
    [router, searchParams]
  );

  const goMarketplace = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      if (isMarketplace) {
        applyMarketplaceQuery(value, false);
      } else {
        router.push(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/");
      }
      onNavigate?.();
    },
    [applyMarketplaceQuery, isMarketplace, onNavigate, router]
  );

  const fetchSuggestions = useCallback(async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setItems([]);
      setError(null);
      setIsLoading(false);
      setOpen(false);
      return;
    }
    const id = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);
    setOpen(true);
    updateMenuBox();
    try {
      const result = await listCostumes({ q: trimmed, pageSize: SUGGEST_PAGE_SIZE });
      if (id !== requestIdRef.current) return;
      setItems(result.data);
      setActiveIndex(-1);
    } catch {
      if (id !== requestIdRef.current) return;
      setItems([]);
      setError("Couldn’t load matches");
    } finally {
      if (id === requestIdRef.current) setIsLoading(false);
    }
  }, [updateMenuBox]);

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      if (isMarketplace) {
        applyMarketplaceQuery(q, true);
        return;
      }
      void fetchSuggestions(q);
    }, DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [q, isMarketplace, applyMarketplaceQuery, fetchSuggestions]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    if (!isMarketplace && activeIndex >= 0 && items[activeIndex]) {
      router.push(`/costumes/${items[activeIndex].id}`);
      setOpen(false);
      onNavigate?.();
      return;
    }
    goMarketplace(q);
    setOpen(false);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (isMarketplace || !open) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => {
        if (items.length === 0) return -1;
        return current < items.length - 1 ? current + 1 : 0;
      });
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => {
        if (items.length === 0) return -1;
        return current <= 0 ? items.length - 1 : current - 1;
      });
    }
  }

  const formClass =
    variant === "desktop"
      ? "hidden flex-1 md:flex md:max-w-xl lg:max-w-2xl"
      : "flex gap-2";

  return (
    <form onSubmit={handleSubmit} className={formClass}>
      <div ref={wrapRef} className="navbar-search-rail relative flex w-full items-center gap-2 rounded-full pl-4 pr-1.5">
        <Search className="size-4 shrink-0 text-primary/70" />
        <Input
          value={q}
          onChange={(event) => {
            setQ(event.target.value);
            setActiveIndex(-1);
            if (!isMarketplace && event.target.value.trim()) {
              setOpen(true);
              updateMenuBox();
            }
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (!isMarketplace && q.trim()) {
              setOpen(true);
              updateMenuBox();
            }
          }}
          onBlur={() => {
            window.setTimeout(() => setOpen(false), 150);
          }}
          placeholder={variant === "desktop" ? "Search costumes, themes, characters…" : "Search costumes…"}
          aria-label="Search costumes"
          role="combobox"
          aria-expanded={!isMarketplace && open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          autoComplete="off"
          className="h-10 flex-1 border-0 bg-transparent px-2 shadow-none placeholder:text-muted-foreground/70 focus-visible:ring-0"
        />
        <Button
          type="submit"
          size="sm"
          className={
            variant === "desktop"
              ? "h-8 rounded-full px-4 text-xs font-semibold hover-snap"
              : "h-10 rounded-full px-4 hover-snap"
          }
        >
          {variant === "desktop" ? "Search" : "Go"}
        </Button>
      </div>
      {!isMarketplace ? (
        <SearchSuggestions
          open={open}
          query={q.trim()}
          items={items}
          isLoading={isLoading}
          error={error}
          activeIndex={activeIndex}
          listboxId={listboxId}
          menuBox={menuBox}
          onHighlight={setActiveIndex}
          onSelect={(costume) => {
            router.push(`/costumes/${costume.id}`);
            setOpen(false);
            onNavigate?.();
          }}
        />
      ) : null}
    </form>
  );
}
```

Fix mobile layout: the Go button was inside the rail in this sketch. Keep Go **outside** the rail for mobile, matching current Navbar (rail + separate button). Desktop Search stays **inside** the rail.

Mobile structure:

```tsx
<form className="flex gap-2">
  <div ref={wrapRef} className="navbar-search-rail flex flex-1 ...">input</div>
  <Button>Go</Button>
  <SearchSuggestions />
</form>
```

Desktop: Search button inside the rail.

- [ ] **Step 2: Replace Navbar search**

Remove `NavbarSearch` and `NavbarSearchMobile`. Import `CostumeSearch`.

Desktop slot:

```tsx
<Suspense fallback={<div className="hidden flex-1 md:block" />}>
  <CostumeSearch variant="desktop" />
</Suspense>
```

Mobile drawer:

```tsx
<Suspense fallback={null}>
  <CostumeSearch variant="mobile" onNavigate={() => setMenuOpen(false)} />
</Suspense>
```

Remove unused `Search` icon import from Navbar if it is only used by the old search forms.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/search/CostumeSearch.tsx apps/web/src/components/Navbar.tsx
git commit -m "feat: live-filter marketplace search and dropdown elsewhere"
```

---

### Task 6: Browser verification

- [ ] **Step 1:** Start `npm run dev` if needed. Seed data is already available (`elsa` or any known costume name from seed).

- [ ] **Step 2:** On `http://localhost:3000/` type a known fragment. After ~300ms the grid and `?q=` update. Existing category chips stay. Clear the box → `q` drops.

- [ ] **Step 3:** Open a costume detail page. Type in search → dropdown. Click a row → that costume. Enter with no highlight → marketplace. Arrow + Enter → highlighted costume. Escape closes the list.

- [ ] **Step 4:** If anything fails, fix and re-verify. Do not mark complete on a screenshot-only check.

---

## Self-Review

1. **Spec coverage:** live-filter `/`, dropdown elsewhere, click vs Enter, name/theme/category OR, keep filters, reuse list API, debounce 300ms, pageSize 8, no auto-highlight, Other-category AND, LIKE escape, browser checks — all have tasks.
2. **Placeholders:** none.
3. **Types:** `Costume`, `CostumeListQuery`, `buildCostumeListWhere` names are consistent across tasks.
