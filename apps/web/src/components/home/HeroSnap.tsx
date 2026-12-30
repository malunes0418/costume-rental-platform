"use client";

import Link from "next/link";

import { SnapHand, SnapRays } from "@/components/snap/art";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { costumeHref } from "@/components/snap/CostumeTile";
import { buttonVariants } from "@/components/ui/button";
import type { Costume } from "@/lib/costumes";
import { formatPeso } from "@/lib/money";
import { mainPhoto } from "@/lib/photo";
import { calculateCostumePrice } from "@/lib/pricing";
import { shopName } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { wordyDay } from "@/lib/wearDate";

export function snapFacts(costume: Costume, wearDate: string) {
  const size = costume.size ? `Size ${costume.size} from` : "From";
  const price = formatPeso(calculateCostumePrice(costume, 3).subtotal);
  return `${size} ${shopName(costume)}. ${price} for 3 days, free on ${wordyDay(wearDate)}.`;
}

/** The photo, the snapping hand and the spark. Remounts on every turn so the snap replays. */
export function SnapStage({
  costume,
  turn,
  onSnap,
  busy,
  className
}: {
  costume: Costume | null;
  turn: number;
  onSnap: () => void;
  busy: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative h-[392px] w-[440px] shrink-0", className)}>
      <div
        key={`photo-${turn}`}
        className="absolute left-1.5 top-2.5 w-[292px] -rotate-3 animate-photo-snap rounded-[14px] bg-white p-2.5"
      >
        {costume ? (
          <CostumePhoto photo={mainPhoto(costume)} alt={`${costume.name} costume`} eager className="rounded-md" />
        ) : (
          <span className="block aspect-[4/5] rounded-md bg-tile" />
        )}
      </div>
      <SnapRays
        key={`rays-${turn}`}
        className="absolute -top-3.5 left-[252px] h-[110px] w-[150px] origin-[75px_32px] animate-spark-pop"
      />
      <button
        type="button"
        onClick={onSnap}
        disabled={busy}
        aria-label="Snap for another costume"
        className="absolute left-[226px] top-[68px] rounded-3xl border-0 bg-transparent p-0 text-ink"
      >
        <SnapHand key={`hand-${turn}`} className="h-[372px] w-[204px] origin-[15%_100%] animate-hand-snap" />
      </button>
    </div>
  );
}

type HeroSnapProps = {
  costume: Costume | null;
  wearDate: string;
  turn: number;
  busy: boolean;
  /** Nothing at all is free that day. */
  nobody: boolean;
  onSnap: () => void;
};

export function HeroSnap({ costume, wearDate, turn, busy, nobody, onSnap }: HeroSnapProps) {
  const long = (costume?.name.length ?? 0) > 20;

  return (
    <section aria-label="Tonight you could be" className="hidden bg-coral md:block">
      <div className="shell shell-narrow flex items-center justify-between gap-10 pb-3 pt-2">
        <div className="min-w-0 max-w-[690px] flex-1">
          <p
            aria-live="polite"
            className={cn(
              "font-display m-0 text-balance",
              long ? "text-[clamp(42px,5.6vw,72px)]" : "text-[clamp(50px,7.7vw,98px)]",
              "leading-[.94]"
            )}
          >
            {nobody ? "Nobody's free that day." : costume ? `Snap! You're ${costume.name}.` : "Snap! You're…"}
          </p>
          <p className="m-0 mt-5 min-h-7 text-[19px] font-medium">
            {nobody ? "Try the day before or after." : costume ? snapFacts(costume, wearDate) : ""}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {costume ? (
              <Link
                href={costumeHref(costume.id, wearDate)}
                className={buttonVariants({ variant: "ink", size: "lg" })}
              >
                Rent this look
              </Link>
            ) : null}
            {nobody ? null : (
              <button
                type="button"
                onClick={onSnap}
                disabled={busy}
                className={cn(buttonVariants({ variant: "paper", size: "lg" }), "pl-5 disabled:opacity-100")}
              >
                <SnapHand className="h-[38px]" />
                Snap again
              </button>
            )}
          </div>
        </div>
        <SnapStage costume={costume} turn={turn} busy={busy} onSnap={onSnap} className="hidden lg:block" />
      </div>
    </section>
  );
}
