"use client";

import { Cross2Icon } from "@radix-ui/react-icons";
import { cn } from "@/lib/utils";
import { categoryLabel } from "./constants";
import type { MarketplaceFilters } from "./FilterSidebar";
import { formatWearDate } from "@/lib/wearDate";

interface FilterChipsProps {
  filters: MarketplaceFilters;
  query?: string;
  wear?: string;
  priceBounds: { min: number; max: number };
  onRemove: (key: keyof MarketplaceFilters | "q" | "wear") => void;
  onClearAll: () => void;
  className?: string;
}

type Chip = { key: keyof MarketplaceFilters | "q" | "wear"; label: string };

function buildChips(
  filters: MarketplaceFilters,
  query: string | undefined,
  wear: string | undefined,
  priceBounds: { min: number; max: number }
): Chip[] {
  const chips: Chip[] = [];

  if (query?.trim()) {
    chips.push({ key: "q", label: `"${query.trim()}"` });
  }
  if (wear) {
    chips.push({ key: "wear", label: formatWearDate(wear, "short") });
  }
  if (filters.category) {
    chips.push({ key: "category", label: categoryLabel(filters.category) });
  }
  if (filters.size) {
    chips.push({ key: "size", label: `Size ${filters.size}` });
  }
  if (filters.gender) {
    chips.push({ key: "gender", label: filters.gender });
  }
  if (filters.theme) {
    chips.push({ key: "theme", label: filters.theme });
  }
  const hasPriceFilter =
    (filters.priceMin !== undefined && filters.priceMin > priceBounds.min) ||
    (filters.priceMax !== undefined && filters.priceMax < priceBounds.max);
  if (hasPriceFilter) {
    const lo = filters.priceMin ?? priceBounds.min;
    const hi = filters.priceMax ?? priceBounds.max;
    chips.push({ key: "priceMin", label: `₱${lo.toLocaleString()} – ₱${hi.toLocaleString()}` });
  }

  return chips;
}

export function FilterChips({
  filters,
  query,
  wear,
  priceBounds,
  onRemove,
  onClearAll,
  className,
}: FilterChipsProps) {
  const chips = buildChips(filters, query, wear, priceBounds);

  if (chips.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {chips.map((chip) => (
        <button
          key={`${chip.key}-${chip.label}`}
          type="button"
          onClick={() => {
            if (chip.key === "priceMin") {
              onRemove("priceMin");
              onRemove("priceMax");
            } else {
              onRemove(chip.key);
            }
          }}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-primary/25 bg-brand-coral-soft px-3 py-1.5 text-xs font-semibold text-primary transition-[background,transform] hover:bg-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.98] motion-reduce:active:scale-100"
        >
          {chip.label}
          <span className="sr-only">, remove filter</span>
          <Cross2Icon className="size-3" />
        </button>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="text-xs font-semibold text-primary underline-offset-2 hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}
