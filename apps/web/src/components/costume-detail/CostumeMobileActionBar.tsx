"use client";

import { Button } from "@/components/ui/button";

interface CostumeMobileActionBarProps {
  priceLabel: string;
  priceAmount: string;
  isAddingToCart: boolean;
  onReserve: () => void;
  onAddToCart: () => void;
  onMessageVendor?: () => void;
}

export function CostumeMobileActionBar({
  priceLabel,
  priceAmount,
  isAddingToCart,
  onReserve,
  onAddToCart,
  onMessageVendor
}: CostumeMobileActionBarProps) {
  return (
    <div className="costume-mobile-bar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md xl:hidden">
      <div className="mx-auto flex max-w-[1400px] items-center gap-2 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="min-w-0 shrink">
          <p className="truncate font-display text-base font-semibold text-foreground">{priceAmount}</p>
          <p className="truncate text-[11px] text-muted-foreground">{priceLabel}</p>
        </div>
        {onMessageVendor ? (
          <Button
            variant="outline"
            className="h-10 shrink-0 px-2.5 text-sm font-semibold"
            onClick={onMessageVendor}
            aria-label="Message vendor"
          >
            Message
          </Button>
        ) : null}
        <Button variant="outline" className="h-10 shrink-0 px-2.5 text-sm font-semibold" onClick={onAddToCart} disabled={isAddingToCart}>
          {isAddingToCart ? "Adding..." : "Add"}
        </Button>
        <Button className="h-10 shrink-0 px-3 text-sm font-semibold hover-snap" onClick={onReserve}>
          Reserve
        </Button>
      </div>
    </div>
  );
}
