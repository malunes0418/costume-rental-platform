"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, Suspense } from "react";
import { ApiError } from "../lib/api";
import { CostumeCard, CostumeCardSkeleton } from "../components/CostumeCard";
import { listCostumeBrowseMeta, listCostumes, type Costume, type CostumeBrowseMeta, type CostumeListQuery } from "../lib/costumes";
import { myWishlist } from "../lib/account";
import { useAuth } from "../lib/auth";
import { Button } from "@/components/ui/button";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import {
  ChevronLeftIcon as ChevronLeft,
  ChevronRightIcon as ChevronRight,
} from "@radix-ui/react-icons";
import { cn } from "@/lib/utils";
import { type MarketplaceFilters } from "@/components/marketplace/FilterSidebar";
import { CollectionFilterBar } from "@/components/marketplace/CollectionFilterBar";
import { MobileFilters } from "@/components/marketplace/MobileFilters";
import { FilterChips } from "@/components/marketplace/FilterChips";
import { ResultsToolbar, type ViewMode } from "@/components/marketplace/ResultsToolbar";
import { categoryLabel } from "@/components/marketplace/constants";
import { MarketplaceLoadingStage } from "@/components/marketplace/MarketplaceLoadingStage";
import { StorefrontHero } from "@/components/marketplace/StorefrontHero";
import { CategoryCards } from "@/components/marketplace/CategoryCards";

const PAGE_SIZE = 12;

function parseNumber(value: string | null): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function MarketplacePageInner() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") || undefined;
  const category = searchParams.get("category") || undefined;
  const size = searchParams.get("size") || undefined;
  const gender = searchParams.get("gender") || undefined;
  const theme = searchParams.get("theme") || undefined;
  const sort = searchParams.get("sort") || undefined;
  const view: ViewMode = "grid";
  const page = Math.max(1, parseNumber(searchParams.get("page")) ?? 1);
  const priceMin = parseNumber(searchParams.get("priceMin"));
  const priceMax = parseNumber(searchParams.get("priceMax"));

  const [items, setItems] = useState<Costume[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [browseMeta, setBrowseMeta] = useState<CostumeBrowseMeta | null>(null);
  const [metaLoading, setMetaLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [wishlistNote, setWishlistNote] = useState<string | null>(null);

  const isApprovedVendor = user?.vendor_status === "APPROVED";
  const ownerScope = isApprovedVendor && searchParams.get("owner") === "mine" ? "mine" : "all";

  const serverQuery = useMemo<CostumeListQuery>(() => {
    const query: CostumeListQuery = {
      page,
      pageSize: PAGE_SIZE,
      q,
      category,
      size,
      gender,
      theme,
      priceMin,
      priceMax,
      sort: sort === "price_asc" || sort === "price_desc" ? sort : undefined,
    };
    if (isApprovedVendor && ownerScope === "mine" && user) {
      query.ownerId = user.id;
    }
    return query;
  }, [page, q, category, size, gender, theme, priceMin, priceMax, sort, isApprovedVendor, ownerScope, user]);

  const metaQuery = useMemo(() => {
    const query: Pick<CostumeListQuery, "q" | "category" | "ownerId"> = { q, category };
    if (isApprovedVendor && ownerScope === "mine" && user) query.ownerId = user.id;
    return query;
  }, [q, category, isApprovedVendor, ownerScope, user]);

  const updateParams = useCallback(
    (updates: Record<string, string | undefined | null>, resetPage = true) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(updates)) {
        if (val === undefined || val === null || val === "") {
          params.delete(key);
        } else {
          params.set(key, val);
        }
      }
      if (resetPage) params.delete("page");
      const qs = params.toString();
      router.replace(qs ? `/?${qs}` : "/");
    },
    [router, searchParams]
  );

  const filters: MarketplaceFilters = useMemo(
    () => ({ category, size, gender, theme, priceMin, priceMax }),
    [category, size, gender, theme, priceMin, priceMax]
  );

  const priceBounds = browseMeta
    ? { min: browseMeta.priceMin, max: browseMeta.priceMax }
    : { min: 0, max: 10000 };

  const facets = browseMeta
    ? { sizes: browseMeta.sizes, genders: browseMeta.genders, themes: browseMeta.themes }
    : { sizes: [], genders: [], themes: [] };

  const hasActiveFilters = Boolean(
    q || category || size || gender || theme || priceMin !== undefined || priceMax !== undefined
  );

  useEffect(() => {
    if (isAuthLoading) return;
    if (user?.role === "ADMIN") router.replace("/admin");
  }, [user, isAuthLoading, router]);

  useEffect(() => {
    if (!user) {
      setSavedIds(new Set());
      return;
    }
    myWishlist()
      .then((list) => {
        setSavedIds(new Set(list.map((i) => i.costume_id)));
        setWishlistNote(null);
      })
      .catch(() => {
        setWishlistNote("Saved costumes could not be loaded. Hearts on these cards may be out of date.");
      });
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    setMetaLoading(true);
    listCostumeBrowseMeta(metaQuery)
      .then((meta) => {
        if (!cancelled) setBrowseMeta(meta);
      })
      .catch(() => {
        if (!cancelled) setBrowseMeta(null);
      })
      .finally(() => {
        if (!cancelled) setMetaLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [metaQuery, reloadKey]);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    listCostumes(serverQuery)
      .then((res) => {
        if (cancelled) return;
        setItems(res.data);
        setTotal(res.total);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setItems([]);
        setTotal(0);
        setError(e instanceof ApiError ? e.message : "Failed to load costumes");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [serverQuery, reloadKey]);

  const canPrev = page > 1;
  const canNext = page * PAGE_SIZE < total;

  function handleFilterChange(next: Partial<MarketplaceFilters>) {
    const updates: Record<string, string | null> = {};
    const keys = ["category", "size", "gender", "theme"] as const;
    for (const key of keys) {
      if (key in next) {
        updates[key] = next[key] || null;
      }
    }
    if ("priceMin" in next) {
      updates.priceMin = next.priceMin !== undefined ? String(next.priceMin) : null;
    }
    if ("priceMax" in next) {
      updates.priceMax = next.priceMax !== undefined ? String(next.priceMax) : null;
    }
    updateParams(updates);
  }

  function handleRemoveFilter(key: keyof MarketplaceFilters | "q") {
    if (key === "q") {
      updateParams({ q: null });
      return;
    }
    if (key === "priceMin" || key === "priceMax") {
      updateParams({ priceMin: null, priceMax: null });
      return;
    }
    updateParams({ [key]: null });
  }

  function handleClearAll() {
    router.replace("/");
  }

  function handleClearFacets() {
    updateParams({
      size: null,
      gender: null,
      theme: null,
      priceMin: null,
      priceMax: null,
    });
  }

  if (user?.role === "ADMIN") {
    return (
      <p role="status" className="px-6 py-16 font-display text-2xl text-foreground">
        Opening admin
      </p>
    );
  }

  function listingStatus(costume: Costume) {
    if (ownerScope !== "mine") return null;
    if (costume.status === "DRAFT") return { label: "Draft", tone: "draft" as const };
    if (costume.status === "HIDDEN") return { label: "Hidden", tone: "hidden" as const };
    if (costume.status === "FLAGGED") return { label: "Flagged", tone: "flagged" as const };
    if (costume.status === "ACTIVE") return { label: "Live", tone: "live" as const };
    return null;
  }

  return (
    <div className="marketplace-shell flex flex-1 flex-col">
      {!hasActiveFilters ? (
        <>
          <StorefrontHero />
          <CategoryCards />
        </>
      ) : null}
      <div
        id="catalog"
        className="marketplace-content scroll-mt-[calc(var(--navbar-height)+1rem)]"
      >
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {q ? `Results for “${q}”` : category ? categoryLabel(category) : "All costumes"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {total > 0 ? `${total} costume${total === 1 ? "" : "s"}` : "Browse by size, theme, and budget."}
            </p>
          </div>
        </header>
        {isApprovedVendor && user && (
          <div className="mb-5 flex gap-4 border-b border-border" role="group" aria-label="Catalog scope">
            {(["all", "mine"] as const).map((scope) => (
              <button
                key={scope}
                type="button"
                onClick={() => updateParams({ owner: scope === "mine" ? "mine" : null })}
                className={cn(
                  "border-b-2 pb-2 text-sm",
                  ownerScope === scope
                    ? "border-foreground font-medium text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {scope === "all" ? "All costumes" : "My listings"}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-4">
          <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <MobileFilters
                filters={filters}
                facets={facets}
                priceBounds={priceBounds}
                onChange={handleFilterChange}
                onClearFacets={handleClearFacets}
                loading={metaLoading}
              />
              <CollectionFilterBar
                filters={filters}
                facets={facets}
                priceBounds={priceBounds}
                onChange={handleFilterChange}
                loading={metaLoading}
              />
            </div>
            <ResultsToolbar
              total={total}
              sort={sort || "_newest"}
              view={view}
              showView={false}
              onSortChange={(val) =>
                updateParams({ sort: val === "_newest" ? null : val })
              }
              onViewChange={(v) => updateParams({ view: v === "grid" ? null : v })}
            />
          </div>

            <FilterChips
              filters={filters}
              query={q}
              priceBounds={priceBounds}
              onRemove={handleRemoveFilter}
              onClearAll={handleClearAll}
            />

            {wishlistNote ? (
              <p role="status" className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
                {wishlistNote}
              </p>
            ) : null}

            {error && !isLoading ? (
              <LoadFailure
                title="The catalog did not load"
                message={error}
                onRetry={() => setReloadKey((key) => key + 1)}
              />
            ) : view === "grid" ? (
              <div
                className="marketplace-card-grid grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4"
                aria-busy={isLoading}
              >
                {isLoading ? (
                  <>
                    <p className="sr-only" role="status">Updating the catalog</p>
                    {Array.from({ length: PAGE_SIZE }).map((_, i) => <CostumeCardSkeleton key={i} />)}
                  </>
                ) : items.length ? (
                  items.map((c) => {
                    const status = listingStatus(c);
                    return (
                      <CostumeCard
                        key={c.id}
                        costume={c}
                        savedIds={savedIds}
                        variant="grid"
                        statusLabel={status?.label}
                        statusTone={status?.tone}
                      />
                    );
                  })
                ) : (
                  <EmptyState scope={ownerScope} hasFilters={hasActiveFilters} onClear={handleClearAll} />
                )}
              </div>
            ) : (
              <div className="space-y-3" aria-busy={isLoading}>
                {isLoading ? (
                  <>
                    <p className="sr-only" role="status">Updating the catalog</p>
                    {Array.from({ length: PAGE_SIZE }).map((_, i) => (
                      <CostumeCardSkeleton key={i} variant="list" />
                    ))}
                  </>
                ) : items.length ? (
                  items.map((c) => {
                    const status = listingStatus(c);
                    return (
                      <CostumeCard
                        key={c.id}
                        costume={c}
                        savedIds={savedIds}
                        variant="list"
                        statusLabel={status?.label}
                        statusTone={status?.tone}
                      />
                    );
                  })
                ) : (
                  <EmptyState scope={ownerScope} hasFilters={hasActiveFilters} onClear={handleClearAll} />
                )}
              </div>
            )}

            {!error && (canPrev || canNext) && (
              <div className="flex items-center justify-center gap-4 pt-6">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!canPrev || isLoading}
                  onClick={() => updateParams({ page: String(page - 1) }, false)}
                  className="rounded-xl"
                >
                  <ChevronLeft className="mr-1 size-4" />
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {page}
                  {total > 0 && ` of ${Math.ceil(total / PAGE_SIZE)}`}
                </span>
                <Button
                  type="button"
                  disabled={!canNext || isLoading}
                  onClick={() => updateParams({ page: String(page + 1) }, false)}
                  className="rounded-xl"
                >
                  Next
                  <ChevronRight className="ml-1 size-4" />
                </Button>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  scope,
  hasFilters,
  onClear,
}: {
  scope: "all" | "mine";
  hasFilters: boolean;
  onClear: () => void;
}) {
  const title = scope === "mine"
    ? "No listings match"
    : hasFilters
      ? "No costumes match this search"
      : "No costumes yet";
  const body = scope === "mine"
    ? "Clear the filters to see every listing you have."
    : hasFilters
      ? "Clear the filters to see the full catalog."
      : "Published costumes show up here.";
  return (
    <div className="marketplace-empty-stage col-span-full flex flex-col items-start gap-3 rounded-lg border border-border bg-card px-6 py-10">
      <p className="text-lg font-semibold text-foreground">{title}</p>
      <p className="max-w-[52ch] text-pretty text-sm leading-relaxed text-muted-foreground">{body}</p>
      {hasFilters ? (
        <Button type="button" onClick={onClear} className="mt-2">
          Clear all filters
        </Button>
      ) : null}
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<MarketplaceLoadingStage />}>
      <MarketplacePageInner />
    </Suspense>
  );
}
