"use client";

import { useState } from "react";
import { ChevronDownIcon } from "@radix-ui/react-icons";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { MarketplaceFacets, MarketplaceFilters } from "./FilterSidebar";

interface CollectionFilterBarProps {
  filters: MarketplaceFilters;
  facets: MarketplaceFacets;
  priceBounds: { min: number; max: number };
  onChange: (next: Partial<MarketplaceFilters>) => void;
  loading?: boolean;
}

function FilterMenu({
  label,
  value,
  options,
  onSelect,
}: {
  label: string;
  value?: string;
  options: string[];
  onSelect: (next?: string) => void;
}) {
  const [open, setOpen] = useState(false);

  if (options.length === 0) return null;

  function choose(next?: string) {
    onSelect(next);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-9 items-center gap-1 rounded-sm border border-border bg-card px-3 text-sm text-foreground hover:bg-muted",
            value && "border-foreground"
          )}
        >
          {value ? `${label}: ${value}` : label}
          <ChevronDownIcon className="size-3.5 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="max-h-72 w-52 overflow-y-auto rounded-sm p-1">
        <button
          type="button"
          onClick={() => choose(undefined)}
          className={cn(
            "flex w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted",
            !value && "font-medium"
          )}
        >
          Any {label.toLowerCase()}
        </button>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => choose(option === value ? undefined : option)}
            className={cn(
              "flex w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted",
              value === option && "font-medium"
            )}
          >
            {option}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

export function CollectionFilterBar({
  filters,
  facets,
  priceBounds,
  onChange,
  loading = false,
}: CollectionFilterBarProps) {
  const priceMin = filters.priceMin ?? priceBounds.min;
  const priceMax = filters.priceMax ?? priceBounds.max;
  const priceActive =
    (filters.priceMin !== undefined && filters.priceMin > priceBounds.min) ||
    (filters.priceMax !== undefined && filters.priceMax < priceBounds.max);

  return (
    <div className="hidden flex-wrap items-center gap-2 lg:flex" aria-label="Filters">
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading filters</p>
      ) : (
        <>
          <FilterMenu
            label="Size"
            value={filters.size}
            options={facets.sizes}
            onSelect={(size) => onChange({ size })}
          />
          <FilterMenu
            label="Gender"
            value={filters.gender}
            options={facets.genders}
            onSelect={(gender) => onChange({ gender })}
          />
          <FilterMenu
            label="Theme"
            value={filters.theme}
            options={facets.themes}
            onSelect={(theme) => onChange({ theme })}
          />
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className={cn(
                  "inline-flex h-9 items-center gap-1 rounded-sm border border-border bg-card px-3 text-sm text-foreground hover:bg-muted",
                  priceActive && "border-foreground"
                )}
              >
                {priceActive ? `₱${priceMin.toLocaleString()}–₱${priceMax.toLocaleString()}` : "Price"}
                <ChevronDownIcon className="size-3.5 text-muted-foreground" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 rounded-sm p-3">
              <p className="mb-2 text-sm font-medium text-foreground">Price</p>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={priceBounds.min}
                  max={priceMax}
                  value={priceMin}
                  onChange={(event) => {
                    const val = Number(event.target.value);
                    if (!Number.isFinite(val)) return;
                    onChange({ priceMin: Math.min(Math.max(val, priceBounds.min), priceMax) });
                  }}
                  className="h-9 rounded-sm"
                  aria-label="Minimum price"
                />
                <span className="text-muted-foreground">–</span>
                <Input
                  type="number"
                  min={priceMin}
                  max={priceBounds.max}
                  value={priceMax}
                  onChange={(event) => {
                    const val = Number(event.target.value);
                    if (!Number.isFinite(val)) return;
                    onChange({ priceMax: Math.max(Math.min(val, priceBounds.max), priceMin) });
                  }}
                  className="h-9 rounded-sm"
                  aria-label="Maximum price"
                />
              </div>
            </PopoverContent>
          </Popover>
        </>
      )}
    </div>
  );
}
