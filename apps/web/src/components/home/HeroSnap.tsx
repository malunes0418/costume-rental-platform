"use client";

import Link from "next/link";
import type { CSSProperties } from "react";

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

/**
 * The photo, the snapping hand and the spark. The hand winds up while we look for someone,
 * then each turn remounts the lot so the snap replays and the last look falls away.
 */
export function SnapStage({
  costume,
  last,
  turn,
  winding,
  onSnap,
  busy,
  className
}: {
  costume: Costume | null;
  last: Costume | null;
  turn: number;
  winding: boolean;
  onSnap: () => void;
  busy: boolean;
  className?: string;
}) {
  // Keyed by turn, so the print on show is the same element that falls on the next snap.
  const prints = [
    ...(turn > 0 ? [{ turn: turn - 1, look: last, gone: true }] : []),
    { turn, look: costume, gone: false }
  ];

  return (
    <div className={cn("relative h-[392px] w-[440px] shrink-0", className)}>
      {prints.map(({ turn: shownOn, look, gone }) => (
        <div
          key={`photo-${shownOn}`}
          aria-hidden={gone || undefined}
          className={cn(
            "absolute left-1.5 top-2.5 w-[292px] -rotate-3 rounded-[14px] bg-white p-2.5",
            gone ? "pointer-events-none animate-print-drop" : shownOn > 0 && "animate-photo-snap"
          )}
        >
          {look ? (
            <CostumePhoto photo={mainPhoto(look)} alt={`${look.name} costume`} eager className="rounded-md" />
          ) : (
            <span className="block aspect-[4/5] rounded-md bg-tile" />
          )}
        </div>
      ))}
      <SnapRays
        key={`rays-${turn}`}
        className={cn(
          "absolute -top-3.5 left-[252px] h-[110px] w-[150px] origin-[75px_32px] transition-[scale] duration-150",
          winding ? "scale-0" : "animate-spark-pop"
        )}
      />
      <button
        type="button"
        onClick={onSnap}
        disabled={busy}
        aria-label="Snap for another costume"
        className="absolute left-[226px] top-[68px] rounded-3xl border-0 bg-transparent p-0 text-ink"
      >
        <SnapHand
          key={`hand-${turn}`}
          className={cn(
            "h-[372px] w-[204px] origin-[15%_100%] transition-[rotate] duration-150 ease-(--ease-snap)",
            winding && "rotate-[16deg]",
            turn > 0 && "animate-hand-snap"
          )}
        />
      </button>
    </div>
  );
}

/** The new name lands a word at a time. The spaces stay real so it reads and wraps as one line. */
function NameIn({ children }: { children: string }) {
  return children.split(" ").map((word, index) => (
    <span key={index}>
      {index ? " " : ""}
      <span
        className="inline-block origin-bottom-left animate-name-in"
        style={{ animationDelay: `${60 + Math.min(index, 5) * 50}ms` } as CSSProperties}
      >
        {word}
      </span>
    </span>
  ));
}

type HeroSnapProps = {
  costume: Costume | null;
  last: Costume | null;
  wearDate: string;
  turn: number;
  busy: boolean;
  winding: boolean;
  /** Nothing at all is free that day. */
  nobody: boolean;
  onSnap: () => void;
};

export function HeroSnap({ costume, last, wearDate, turn, busy, winding, nobody, onSnap }: HeroSnapProps) {
  const long = (costume?.name.length ?? 0) > 20;

  return (
    // Above the hem, which would paint over the wrist while it moves.
    <section aria-label="Tonight you could be" className="relative z-[1] hidden overflow-x-clip bg-coral md:block">
      <div className="shell shell-narrow flex items-center justify-between gap-10 pb-3 pt-2">
        <div className="min-w-0 max-w-[690px] flex-1">
          <p
            aria-live="polite"
            aria-atomic="true"
            className={cn(
              "font-display m-0 text-balance",
              long ? "text-[clamp(42px,5.6vw,72px)]" : "text-[clamp(50px,7.7vw,98px)]",
              "leading-[.94]"
            )}
          >
            {nobody ? "Nobody's free that day." : costume ? (
              <>
                Snap! You&apos;re <NameIn key={turn}>{`${costume.name}.`}</NameIn>
              </>
            ) : (
              "Snap! You're…"
            )}
          </p>
          <p key={turn} className="m-0 mt-5 min-h-7 animate-rise text-[19px] font-medium [animation-delay:180ms]">
            {nobody ? "Try the day before or after." : costume ? snapFacts(costume, wearDate) : ""}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {costume ? (
              <Link
                href={costumeHref(costume.id, wearDate)}
                className={cn(buttonVariants({ variant: "ink", size: "lg" }), "animate-rise")}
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
        <SnapStage
          costume={costume}
          last={last}
          turn={turn}
          winding={winding}
          busy={busy}
          onSnap={onSnap}
          className="hidden lg:block"
        />
      </div>
    </section>
  );
}
