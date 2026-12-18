"use client";

import Link from "next/link";
import { ArrowRightIcon, ImageIcon } from "@radix-ui/react-icons";
import { resolveApiAsset } from "../lib/assets";
import type { Costume } from "../lib/costumes";
import { formatPeso } from "../lib/money";
import { getCostumePricingSummary } from "../lib/pricing";
import { useAuth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { WishlistButton } from "./WishlistButton";
import { cn } from "@/lib/utils";
import { displayCategory } from "@/components/marketplace/constants";

export type { Costume };

function primaryImage(costume: Costume) {
  const imgs = costume.CostumeImages || [];
  return imgs.find((i) => i.is_primary)?.image_url || imgs[0]?.image_url || "";
}

const STATUS_TONE_CLASSES = {
  live: "border-emerald-400/40 bg-emerald-50/50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400",
  draft: "border-accent/30 bg-brand-gold-soft text-foreground",
  flagged: "border-amber-400/40 bg-amber-50/50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400",
  hidden: "border-destructive/30 bg-destructive/5 text-destructive",
} as const;

interface CostumeCardProps {
  statusLabel?: string;
  statusTone?: "live" | "draft" | "flagged" | "hidden";
  costume: Costume;
  savedIds?: Set<number>;
  variant?: "grid" | "list";
  compact?: boolean;
  showOwnBadge?: boolean;
  onWishlistChange?: (costumeId: number, saved: boolean) => void;
}

export function CostumeCard({
  statusLabel,
  statusTone = "live",
  costume,
  savedIds,
  variant = "grid",
  compact = false,
  showOwnBadge = true,
  onWishlistChange,
}: CostumeCardProps) {
  const { user } = useAuth();
  const img = primaryImage(costume);
  const pricingSummary = getCostumePricingSummary(costume);
  const shownCategory = displayCategory(costume);
  const meta = [shownCategory, costume.size, costume.theme].filter(Boolean);
  const initialSaved = savedIds ? savedIds.has(costume.id) : false;
  const isOwnCostume = !!user && costume.owner_id === user.id;
  const showListingBadge = isOwnCostume && showOwnBadge;

  const statusOverlay = statusLabel ? (
    <span
      className={cn(
        "pointer-events-none absolute left-3 top-3 inline-flex rounded-xl border px-2 py-1 text-[9px] font-semibold uppercase tracking-widest",
        STATUS_TONE_CLASSES[statusTone]
      )}
    >
      {statusLabel}
    </span>
  ) : null;

  if (variant === "list") {
    return (
      <article className="panel-card group flex overflow-hidden transition-shadow">
        <Link
          href={`/costumes/${costume.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="relative w-32 shrink-0 overflow-hidden bg-muted sm:w-40"
        >
          {img ? (
            <img
              src={resolveApiAsset(img)}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex aspect-[3/4] h-full items-center justify-center text-muted-foreground/20">
              <ImageIcon className="size-8" />
            </div>
          )}
          {statusOverlay}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            {showListingBadge && (
              <div className="mb-1">
                <Badge variant="goldSoft" className="rounded-md text-[10px] font-medium">
                  Your listing
                </Badge>
              </div>
            )}
            <p className="font-display text-xl font-semibold text-primary">
              {formatPeso(pricingSummary.amount)}
              <span className="ml-1 text-xs font-normal text-muted-foreground">{pricingSummary.label}</span>
            </p>
            <Link href={`/costumes/${costume.id}`} className="block rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <h3 className="mt-1 line-clamp-2 text-balance font-display text-lg font-semibold text-foreground transition-colors group-hover:text-primary">
                {costume.name}
              </h3>
            </Link>
            {meta.length > 0 && (
              <p className="mt-1 truncate text-xs text-muted-foreground">{meta.join(" · ")}</p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
            {!isOwnCostume && (
              <WishlistButton
                costumeId={costume.id}
                ownerId={costume.owner_id}
                initialSaved={initialSaved}
                size="md"
                onSavedChange={(saved) => onWishlistChange?.(costume.id, saved)}
              />
            )}
            <Link
              href={`/costumes/${costume.id}`}
              tabIndex={-1}
              aria-hidden="true"
              className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground"
            >
              <ArrowRightIcon className="size-4" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col">
      <div
        className={cn(
          "costume-card-frame relative w-full overflow-hidden bg-muted",
          compact ? "aspect-[4/5] rounded-lg" : "aspect-[3/4]"
        )}
      >
        <Link
          href={`/costumes/${costume.id}`}
          id={`costume-card-${costume.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="block h-full w-full"
        >
          {img ? (
            <img
              src={resolveApiAsset(img)}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground/20">
              <ImageIcon className={compact ? "size-8" : "size-12"} />
            </div>
          )}
        </Link>

        {statusOverlay}

        {showListingBadge ? (
          <Badge
            variant="goldSoft"
            className={cn(
              "pointer-events-none absolute rounded-md font-medium backdrop-blur-sm",
              compact ? "right-2 top-2 text-[9px]" : "right-3 top-3 text-[10px]"
            )}
          >
            Your listing
          </Badge>
        ) : (
          <div className={compact ? "absolute right-1.5 top-1.5" : "absolute right-3 top-3"}>
            <WishlistButton
              costumeId={costume.id}
              ownerId={costume.owner_id}
              initialSaved={initialSaved}
              size={compact ? "sm" : "md"}
              onSavedChange={(saved) => onWishlistChange?.(costume.id, saved)}
            />
          </div>
        )}

        {!compact ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-3 flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md"
          >
            <ArrowRightIcon className="size-4" />
          </span>
        ) : null}
      </div>

      <div className={compact ? "mt-2 space-y-0.5" : "mt-3 space-y-1"}>
        <p className={cn("costume-card-price font-display text-primary", compact ? "text-sm" : "text-lg")}>
          {formatPeso(pricingSummary.amount)}
          <span className="ml-1 text-[10px] font-normal text-muted-foreground">{pricingSummary.label}</span>
        </p>
        <Link href={`/costumes/${costume.id}`} className="block rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          <p
            className={cn(
              "line-clamp-2 text-balance font-display leading-snug text-foreground transition-colors group-hover:text-primary",
              compact ? "text-sm" : "text-base"
            )}
          >
            {costume.name}
          </p>
        </Link>
        {meta.length > 0 && (
          <p className="truncate text-[11px] text-muted-foreground">{meta.join(" · ")}</p>
        )}
      </div>
    </article>
  );
}

export function CostumeCardSkeleton({ variant = "grid" }: { variant?: "grid" | "list" }) {
  if (variant === "list") {
    return (
      <div className="panel-card flex overflow-hidden" aria-hidden="true">
        <div className="costume-loading-shimmer w-32 shrink-0 self-stretch min-h-28 sm:w-40" />
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-1">
              <Skeleton className="h-6 w-14" />
              <Skeleton className="h-2.5 w-14" />
            </div>
            <Skeleton className="mt-1 h-6 w-3/4" />
            <Skeleton className="mt-1 h-3 w-1/2" />
          </div>
          <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
            <Skeleton className="size-10 rounded-sm" />
            <Skeleton className="size-10 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <article className="flex flex-col" aria-hidden="true">
      <div className="costume-card-frame relative aspect-[3/4] w-full overflow-hidden bg-muted">
        <div className="costume-loading-shimmer absolute inset-0" />
        <Skeleton className="absolute right-3 top-3 size-9 rounded-sm bg-secondary" />
        <Skeleton className="absolute bottom-3 right-3 size-9 rounded-full bg-primary/80" />
      </div>
      <div className="mt-3 space-y-1">
        <div className="costume-card-price flex items-baseline gap-1">
          <Skeleton className="h-[1.375rem] w-14" />
          <Skeleton className="h-2.5 w-14" />
        </div>
        <Skeleton className="h-5 w-[90%]" />
        <Skeleton className="h-[11px] w-[70%]" />
      </div>
    </article>
  );
}
