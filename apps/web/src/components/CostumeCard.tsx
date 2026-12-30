"use client";

import Link from "next/link";
import { ArrowRightIcon, ImageIcon } from "@radix-ui/react-icons";
import { resolveApiAsset } from "../lib/assets";
import type { Costume } from "../lib/costumes";
import { formatPeso } from "../lib/money";
import { costumeField } from "../lib/costumeField";
import { calculateCostumePrice, getCostumePricingSummary } from "../lib/pricing";
import { RENTAL_DAYS, rentalWindow } from "../lib/wearDate";
import { useAuth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { WishlistButton } from "./WishlistButton";
import { cn } from "@/lib/utils";
import { displayCategory } from "@/components/marketplace/constants";

export type { Costume };

function primaryImage(costume: Costume) {
  const images = costume.CostumeImages ?? [];
  return images.find((image) => image.is_primary) ?? images[0];
}

/** What a renter pays for a standard rental, or the shop's own rate on shop pages. */
function cardPrice(costume: Costume, show: "rental" | "rate") {
  if (show === "rate") {
    const { amount, label } = getCostumePricingSummary(costume);
    return { amount, label };
  }
  return { amount: calculateCostumePrice(costume, RENTAL_DAYS).subtotal, label: `${RENTAL_DAYS} days` };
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
  priceShown?: "rental" | "rate";
  /** Day the visitor searched for. Carried to the costume page as rental dates. */
  wear?: string;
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
  priceShown = "rental",
  wear,
}: CostumeCardProps) {
  const { user } = useAuth();
  const mainImage = primaryImage(costume);
  const img = mainImage?.image_url ?? "";
  const price = cardPrice(costume, priceShown);
  const shopName = costume.owner?.VendorProfile?.business_name?.trim();
  const meta = [costume.size ? `Size ${costume.size}` : null, shopName || displayCategory(costume)].filter(Boolean);
  const href = wear
    ? `/costumes/${costume.id}?${new URLSearchParams(rentalWindow(wear)).toString()}`
    : `/costumes/${costume.id}`;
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
          href={href}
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
              {formatPeso(price.amount)}
              <span className="ml-1 text-xs font-normal text-muted-foreground">{price.label}</span>
            </p>
            <Link href={href} className="block rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <h3 className="mt-1 line-clamp-2 text-balance font-display text-lg font-semibold text-foreground transition-colors group-hover:text-primary">
                {costume.name}
              </h3>
            </Link>
            {meta.length > 0 && (
              <p className="mt-1 truncate text-xs text-muted-foreground">{meta.join(", ")}</p>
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
              href={href}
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

  const figure = mainImage?.cutout_url;

  return (
    <article className="group flex min-w-0 flex-col">
      <div className="relative aspect-[4/5]">
        {/* The name below is the real link. This one only makes the picture clickable. */}
        <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0 block">
          {figure ? (
            <>
              <span className={cn("absolute inset-0 rounded-2xl", costumeField(costume.id))} />
              <img src={resolveApiAsset(figure)} alt="" loading="lazy" className="costume-figure" />
            </>
          ) : img ? (
            <img
              src={resolveApiAsset(img)}
              alt=""
              loading="lazy"
              className="size-full rounded-2xl bg-muted object-cover object-[50%_20%]"
            />
          ) : (
            <span className="flex size-full items-center justify-center rounded-2xl bg-muted text-muted-foreground/40">
              <ImageIcon className="size-10" />
            </span>
          )}
        </Link>

        {statusOverlay}

        {showListingBadge ? (
          <Badge variant="goldSoft" className="pointer-events-none absolute right-2.5 top-2.5 rounded-md font-medium">
            Your listing
          </Badge>
        ) : (
          <div className="absolute right-2 top-2">
            <WishlistButton
              costumeId={costume.id}
              ownerId={costume.owner_id}
              initialSaved={initialSaved}
              onSavedChange={(saved) => onWishlistChange?.(costume.id, saved)}
              className="size-11 rounded-full border-0 bg-background text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            />
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <h3 className={cn("text-pretty leading-tight", compact ? "text-lg" : "text-lg sm:text-xl")}>
            <Link href={href} className="rounded-sm underline-offset-4 hover:underline">
              {costume.name}
            </Link>
          </h3>
          {meta.length > 0 ? <p className="mt-0.5 text-sm text-muted-foreground">{meta.join(", ")}</p> : null}
        </div>
        <p className="shrink-0 whitespace-nowrap font-display text-lg font-bold leading-tight sm:text-right">
          {formatPeso(price.amount)}
          <span className="ml-1.5 font-sans text-sm font-normal text-muted-foreground sm:ml-0 sm:block">
            {price.label}
          </span>
        </p>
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
    <div className="flex flex-col" aria-hidden="true">
      <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
      <Skeleton className="mt-3 h-6 w-3/4" />
      <Skeleton className="mt-1.5 h-4 w-1/2" />
    </div>
  );
}
