"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError } from "@/lib/api";
import { CostumeCard, CostumeCardSkeleton } from "@/components/CostumeCard";
import { listCostumeBrowseMeta, listCostumes, type Costume, type CostumeBrowseMeta, type CostumeListQuery } from "@/lib/costumes";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import {
  ChevronLeftIcon as ChevronLeft,
  ChevronRightIcon as ChevronRight,
} from "@radix-ui/react-icons";
import { cn } from "@/lib/utils";
import { FilterSidebar, type MarketplaceFilters } from "@/components/marketplace/FilterSidebar";
import { MobileFilters } from "@/components/marketplace/MobileFilters";
import { FilterChips } from "@/components/marketplace/FilterChips";
import { ResultsToolbar, type ViewMode } from "@/components/marketplace/ResultsToolbar";
import { CostumeFinder } from "@/components/home/CostumeFinder";
import { categoryLabel } from "@/components/marketplace/constants";
import { BROWSE_ALL_HREF } from "@/lib/browseView";
import { formatWearDate, parseWearDate, rentalWindow } from "@/lib/wearDate";

const PAGE_SIZE = 12;

function parseNumber(value: string | null): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export function CatalogResults({ savedIds }: { savedIds: Set<number> }) {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") || undefined;
  const category = searchParams.get("category") || undefined;
  const size = searchParams.get("size") || undefined;
  const gender = searchParams.get("gender") || undefined;
  const theme = searchParams.get("theme") || undefined;
  const sort = searchParams.get("sort") || undefined;
  const wear = parseWearDate(searchParams.get("wear"));
  const view = (searchParams.get("view") as ViewMode) || "grid";
  const page = Math.max(1, parseNumber(searchParams.get("page")) ?? 1);
  const priceMin = parseNumber(searchParams.get("priceMin"));
  const priceMax = parseNumber(searchParams.get("priceMax"));

  const [items, setItems] = useState<Costume[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [browseMeta, setBrowseMeta] = useState<CostumeBrowseMeta | null>(null);
  const [metaLoading, setMetaLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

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
      ...(wear ? rentalWindow(wear) : {}),
    };
    if (isApprovedVendor && ownerScope === "mine" && user) {
      query.ownerId = user.id;
    }
    return query;
  }, [page, q, category, size, gender, theme, priceMin, priceMax, sort, wear, isApprovedVendor, ownerScope, user]);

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
      router.replace(qs ? `/?${qs}` : BROWSE_ALL_HREF);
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
    q || wear || category || size || gender || theme || priceMin !== undefined || priceMax !== undefined
  );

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

  function handleRemoveFilter(key: keyof MarketplaceFilters | "q" | "wear") {
    if (key === "q" || key === "wear") {
      updateParams({ [key]: null });
      return;
    }
    if (key === "priceMin" || key === "priceMax") {
      updateParams({ priceMin: null, priceMax: null });
      return;
    }
    updateParams({ [key]: null });
  }

  function handleClearAll() {
    router.replace(BROWSE_ALL_HREF);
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
      <header className="mx-auto w-full max-w-[1400px] space-y-5 px-4 pt-6 md:px-6 md:pt-8">
        <CostumeFinder
          sizes={facets.sizes}
          initial={{ q, size, wear }}
          currentParams={searchParams.toString()}
          className="mx-0 max-w-none bg-brand-gold-soft"
        />
        <h1 className="home-heading text-balance">
          {resultsTitle({ q, category, wear })}
        </h1>
      </header>

      <div
        id="marketplace"
        className="marketplace-content scroll-mt-[calc(var(--navbar-height)+1rem)]"
      >
        {isApprovedVendor && user && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm">
            <div className="marketplace-segment" role="group" aria-label="Catalog scope">
              {(["all", "mine"] as const).map((scope) => (
                <button
                  key={scope}
                  type="button"
                  onClick={() => updateParams({ owner: scope === "mine" ? "mine" : null })}
                  className={cn(
                    "marketplace-segment-btn text-muted-foreground",
                    ownerScope === scope && "marketplace-segment-btn--active"
                  )}
                >
                  {scope === "all" ? "All shops" : "My shop"}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {ownerScope === "mine" ? "Costumes you rent out" : "Costumes from every shop"}
            </p>
          </div>
        )}

        <div className="flex gap-6 lg:gap-8">
          <FilterSidebar
            filters={filters}
            facets={facets}
            priceBounds={priceBounds}
            onChange={handleFilterChange}
            loading={metaLoading}
            className="hidden lg:block"
          />

          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <MobileFilters
                filters={filters}
                facets={facets}
                priceBounds={priceBounds}
                onChange={handleFilterChange}
                onClearFacets={handleClearFacets}
                loading={metaLoading}
              />
              <ResultsToolbar
                total={total}
                sort={sort || "_newest"}
                view={view}
                onSortChange={(val) =>
                  updateParams({ sort: val === "_newest" ? null : val })
                }
                onViewChange={(v) => updateParams({ view: v === "grid" ? null : v })}
                className="min-w-0 flex-1"
              />
            </div>

            <FilterChips
              filters={filters}
              query={q}
              wear={wear}
              priceBounds={priceBounds}
              onRemove={handleRemoveFilter}
              onClearAll={handleClearAll}
            />

            {error && !isLoading ? (
              <LoadFailure
                title="The costumes did not load"
                message={error}
                onRetry={() => setReloadKey((key) => key + 1)}
              />
            ) : view === "grid" ? (
              <div
                className="costume-grid pt-6"
                aria-busy={isLoading}
              >
                {isLoading ? (
                  <>
                    <p className="sr-only" role="status">Loading costumes</p>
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
                        wear={wear}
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
                    <p className="sr-only" role="status">Loading costumes</p>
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
                        wear={wear}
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
    </div>
  );
}

function resultsTitle({ q, category, wear }: { q?: string; category?: string; wear?: string }): string {
  const what = q ? `“${q}”` : category ? categoryLabel(category) : null;
  if (wear) return what ? `${what}, free on ${formatWearDate(wear)}` : `Free on ${formatWearDate(wear)}`;
  return what ?? "All costumes";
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
    ? "None of your costumes match"
    : hasFilters
      ? "No costumes match this search"
      : "No costumes yet";
  const body = scope === "mine"
    ? "Clear the filters to see everything you rent out."
    : hasFilters
      ? "Try another day or size, or clear the filters to see everything."
      : "Costumes show up here as soon as a shop publishes them.";
  return (
    <div className="marketplace-empty-stage col-span-full flex flex-col items-start gap-3 rounded-2xl border border-border px-6 py-12">
      <p className="font-display text-2xl text-foreground text-balance md:text-3xl">{title}</p>
      <p className="max-w-[52ch] text-pretty text-sm leading-relaxed text-muted-foreground">{body}</p>
      {hasFilters ? (
        <Button type="button" onClick={onClear} className="mt-2">
          Clear all filters
        </Button>
      ) : null}
    </div>
  );
}
