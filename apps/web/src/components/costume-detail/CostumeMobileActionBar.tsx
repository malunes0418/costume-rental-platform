"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
    <div className="costume-mobile-bar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md lg:hidden">
      <div className="mx-auto flex max-w-[1400px] items-center gap-2 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="w-[4.75rem] shrink-0">
          <p className="truncate font-display text-base font-semibold leading-none text-foreground">{priceAmount}</p>
          <p className="mt-0.5 truncate text-[10px] leading-tight text-muted-foreground">{priceLabel}</p>
        </div>
        <div className={cn("grid min-w-0 flex-1 gap-1.5", onMessageVendor ? "grid-cols-3" : "grid-cols-2")}>
          {onMessageVendor ? (
            <Button
              variant="outline"
              className="h-10 px-2 text-xs font-semibold"
              aria-label="Message vendor"
              onClick={onMessageVendor}
            >
              Message
            </Button>
          ) : null}
          <Button variant="outline" className="h-10 px-2 text-xs font-semibold" onClick={onAddToCart} disabled={isAddingToCart}>
            {isAddingToCart ? "Adding..." : "Add to cart"}
          </Button>
          <Button className="h-10 px-2 text-xs font-semibold hover-snap" onClick={onReserve}>
            Reserve
          </Button>
        </div>
      </div>
    </div>
  );
}
