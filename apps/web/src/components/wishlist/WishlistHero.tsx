"use client";

interface WishlistHeroProps {
  savedCount: number;
  categoryCount: number;
}

export function WishlistHero({ savedCount, categoryCount }: WishlistHeroProps) {
  return (
    <header className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Wishlist</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Saved costumes. Open one to check dates and price before you reserve.
        </p>
      </div>
      <p className="text-sm text-muted-foreground">
        {savedCount} saved
        {categoryCount > 0 ? ` · ${categoryCount} ${categoryCount === 1 ? "category" : "categories"}` : ""}
      </p>
    </header>
  );
}
