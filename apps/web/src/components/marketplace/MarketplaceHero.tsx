"use client";

import { categoryLabel } from "./constants";

interface MarketplaceHeroProps {
  variant: "section" | "browse";
  total: number;
  filteredCount?: number;
  query?: string;
  category?: string;
  filtered?: boolean;
}

export function MarketplaceHero({ variant, total, filteredCount, query, category, filtered }: MarketplaceHeroProps) {
  const hasFilters = filtered ?? Boolean(query || category);
  const matchingCount = filteredCount ?? total;
  const showMatching = hasFilters && matchingCount !== total;
  const browseTitle = query
    ? `Results for “${query}”`
    : category
      ? categoryLabel(category)
      : "Costumes";

  const countLabel = showMatching
    ? `${matchingCount} of ${total} costumes`
    : total > 0
      ? `${total} costumes`
      : null;

  if (variant === "section") {
    return (
      <header className="mb-6">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Marketplace</h2>
        {countLabel ? <p className="mt-1 text-sm text-muted-foreground">{countLabel}</p> : null}
      </header>
    );
  }

  return (
    <header className="border-b border-border bg-card">
      <div className="marketplace-content py-5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{browseTitle}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {countLabel ?? "Browse costumes by size, theme, and budget."}
        </p>
      </div>
    </header>
  );
}
