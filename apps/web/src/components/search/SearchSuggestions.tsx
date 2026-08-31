"use client";

import type { ReactNode } from "react";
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

  let body: ReactNode;
  if (isLoading) {
    body = (
      <li className="flex items-center gap-2 px-3 py-3 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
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
              index === activeIndex ? "bg-muted" : "hover:bg-muted/70"
            )}
          >
            <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
              {img ? (
                // Listing thumbs are remote/API assets, same pattern as CostumeCard.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resolveApiAsset(img)} alt="" className="size-full object-cover" />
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
      style={{ top: menuBox.top, left: menuBox.left, width: Math.max(menuBox.width, 280) }}
    >
      {body}
    </ul>,
    document.body
  );
}
