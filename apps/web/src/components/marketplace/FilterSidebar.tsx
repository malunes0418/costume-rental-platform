"use client";

import { CheckIcon } from "@radix-ui/react-icons";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { RangeSlider } from "./RangeSlider";

export interface MarketplaceFilters {
  category?: string;
  size?: string;
  gender?: string;
  theme?: string;
  priceMin?: number;
  priceMax?: number;
}

export type MarketplaceFacets = {
  sizes: string[];
  genders: string[];
  themes: string[];
};

export type FilterSectionId = "size" | "gender" | "theme" | "price";

/** Desktop sidebar: Size → Gender → Theme → Price (category lives in the top nav). */
export const DESKTOP_FILTER_SECTIONS: FilterSectionId[] = ["size", "gender", "theme", "price"];

/** Mobile sheet: Size and Price range first. */
export const MOBILE_FILTER_SECTIONS: FilterSectionId[] = ["size", "price", "gender", "theme"];

interface FilterFieldsProps {
  filters: MarketplaceFilters;
  facets: MarketplaceFacets;
  priceBounds: { min: number; max: number };
  onChange: (next: Partial<MarketplaceFilters>) => void;
  loading?: boolean;
  idPrefix?: string;
  className?: string;
  sectionOrder?: FilterSectionId[];
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-border pb-5 last:border-0 last:pb-0">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-foreground">{title}</h3>
      {children}
    </div>
  );
}

function RadioOption({
  id,
  name,
  label,
  checked,
  onChange,
}: {
  id: string;
  name: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors",
        checked
          ? "bg-brand-coral-soft/60 text-foreground"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
      )}
    >
      <input
        id={id}
        name={name}
        type="radio"
        checked={checked}
        onClick={() => {
          if (checked) onChange(false);
        }}
        onChange={() => onChange(true)}
        className="size-4 shrink-0 border-border accent-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
      <span className={cn(checked && "font-medium text-foreground")}>{label}</span>
    </label>
  );
}

function FacetSectionSkeleton({ title, rows = 3 }: { title: string; rows?: number }) {
  return (
    <FilterSection title={title}>
      <div className="space-y-0.5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-2.5 px-2 py-1.5">
            <Skeleton className="size-4 shrink-0 rounded" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    </FilterSection>
  );
}

/** Facet filters only — category lives in the top nav. */
export function MarketplaceFilterFields({
  filters,
  facets,
  priceBounds,
  onChange,
  loading = false,
  idPrefix = "filter",
  className,
  sectionOrder = DESKTOP_FILTER_SECTIONS,
}: FilterFieldsProps) {
  const priceMin = filters.priceMin ?? priceBounds.min;
  const priceMax = filters.priceMax ?? priceBounds.max;

  function renderSection(id: FilterSectionId) {
    switch (id) {
      case "size":
        if (loading) return <FacetSectionSkeleton key="size" title="Size" rows={3} />;
        if (facets.sizes.length === 0) return null;
        return (
          <FilterSection key="size" title="Size">
            <div className="space-y-0.5" role="radiogroup" aria-label="Size">
              {facets.sizes.map((size) => (
                <RadioOption
                  key={size}
                  id={`${idPrefix}-size-${size}`}
                  name={`${idPrefix}-size`}
                  label={size}
                  checked={filters.size === size}
                  onChange={(checked) => onChange({ size: checked ? size : undefined })}
                />
              ))}
            </div>
          </FilterSection>
        );
      case "gender":
        if (loading) return <FacetSectionSkeleton key="gender" title="Gender" rows={3} />;
        if (facets.genders.length === 0) return null;
        return (
          <FilterSection key="gender" title="Gender">
            <div className="space-y-0.5" role="radiogroup" aria-label="Gender">
              {facets.genders.map((gender) => (
                <RadioOption
                  key={gender}
                  id={`${idPrefix}-gender-${gender}`}
                  name={`${idPrefix}-gender`}
                  label={gender}
                  checked={filters.gender === gender}
                  onChange={(checked) => onChange({ gender: checked ? gender : undefined })}
                />
              ))}
            </div>
          </FilterSection>
        );
      case "theme":
        if (loading) return <FacetSectionSkeleton key="theme" title="Theme" rows={5} />;
        if (facets.themes.length === 0) return null;
        return (
          <FilterSection key="theme" title="Theme">
            <div className="max-h-48 space-y-0.5 overflow-y-auto pr-1" role="radiogroup" aria-label="Theme">
              {facets.themes.map((theme) => (
                <RadioOption
                  key={theme}
                  id={`${idPrefix}-theme-${theme}`}
                  name={`${idPrefix}-theme`}
                  label={theme}
                  checked={filters.theme === theme}
                  onChange={(checked) => onChange({ theme: checked ? theme : undefined })}
                />
              ))}
            </div>
          </FilterSection>
        );
      case "price":
        if (loading) return <FacetSectionSkeleton key="price" title="Price range" rows={2} />;
        return (
          <FilterSection key="price" title="Price range">
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={priceBounds.min}
                max={priceMax}
                value={priceMin}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isFinite(val)) return;
                  onChange({ priceMin: Math.min(Math.max(val, priceBounds.min), priceMax) });
                }}
                className="h-10 rounded-lg text-base"
                aria-label="Minimum price"
              />
              <span className="text-muted-foreground">–</span>
              <Input
                type="number"
                min={priceMin}
                max={priceBounds.max}
                value={priceMax}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isFinite(val)) return;
                  onChange({ priceMax: Math.max(Math.min(val, priceBounds.max), priceMin) });
                }}
                className="h-10 rounded-lg text-base"
                aria-label="Maximum price"
              />
            </div>
            <div className="mt-4 px-1">
              <RangeSlider
                min={priceBounds.min}
                max={priceBounds.max}
                valueMin={priceMin}
                valueMax={priceMax}
                onChange={(lo, hi) => onChange({ priceMin: lo, priceMax: hi })}
              />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              ₱{priceMin.toLocaleString()} – ₱{priceMax.toLocaleString()}. Per day, or the package price when the costume is sold as a set.
            </p>
          </FilterSection>
        );
    }
  }

  return (
    <div className={cn("space-y-5", className)}>
      {sectionOrder.map((id) => renderSection(id))}
    </div>
  );
}

interface FilterSidebarProps {
  filters: MarketplaceFilters;
  facets: MarketplaceFacets;
  priceBounds: { min: number; max: number };
  onChange: (next: Partial<MarketplaceFilters>) => void;
  loading?: boolean;
  className?: string;
}

export function FilterSidebar({
  filters,
  facets,
  priceBounds,
  onChange,
  loading = false,
  className,
}: FilterSidebarProps) {
  const hasApplied = countActiveFacets(filters, priceBounds) > 0 || Boolean(filters.category);

  return (
    <aside
      className={cn(
        "marketplace-filter-panel sticky top-[calc(var(--navbar-height,7.5rem)+1rem)] w-56 shrink-0 self-start rounded-2xl border border-border p-5 lg:w-60",
        className
      )}
      aria-label="Filters"
    >
      <div className="mb-5 flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-foreground">Filters</h2>
        {hasApplied ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-coral-soft px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-primary">
            <CheckIcon className="size-3" aria-hidden="true" />
            Applied
          </span>
        ) : null}
      </div>
      <p className="mb-5 max-w-[28ch] text-xs leading-relaxed text-muted-foreground">
        Category stays in the top menu. Size, gender, and theme each keep one value.
      </p>

      <MarketplaceFilterFields
        filters={filters}
        facets={facets}
        priceBounds={priceBounds}
        onChange={onChange}
        loading={loading}
        idPrefix="sidebar-filter"
        sectionOrder={DESKTOP_FILTER_SECTIONS}
      />
    </aside>
  );
}

export function countActiveFacets(
  filters: MarketplaceFilters,
  priceBounds: { min: number; max: number }
): number {
  let count = 0;
  if (filters.size) count += 1;
  if (filters.gender) count += 1;
  if (filters.theme) count += 1;
  const hasPrice =
    (filters.priceMin !== undefined && filters.priceMin > priceBounds.min) ||
    (filters.priceMax !== undefined && filters.priceMax < priceBounds.max);
  if (hasPrice) count += 1;
  return count;
}
