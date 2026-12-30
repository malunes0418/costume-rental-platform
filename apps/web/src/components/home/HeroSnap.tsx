"use client";

import Link from "next/link";

import { SnapHand, SnapRays } from "@/components/snap/art";
import { costumeHref } from "@/components/snap/CostumeTile";
import { NameIn, SnapPrint } from "@/components/snap/SnapPrint";
import { buttonVariants } from "@/components/ui/button";
import type { Costume } from "@/lib/costumes";
import { formatPeso } from "@/lib/money";
import { calculateCostumePrice } from "@/lib/pricing";
import { shopName } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { wordyDay } from "@/lib/wearDate";

export function snapFacts(costume: Costume, wearDate: string) {
  const size = costume.size ? `Size ${costume.size} from` : "From";
  const price = formatPeso(calculateCostumePrice(costume, 3).subtotal);
  // Keeps the date in one piece when the line wraps.
  const day = wordyDay(wearDate).replaceAll(" ", "\u00a0");
  return `${size} ${shopName(costume)}. ${price} for 3 days, free on ${day}.`;
}

/** The print, the hand and the spark. The hand winds up while we look for someone, then lets go. */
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
  return (
    <div className={cn("relative h-[392px] w-[440px] shrink-0", className)}>
      <SnapPrint costume={costume} last={last} turn={turn} className="absolute left-1.5 top-2.5 w-[292px] p-2.5" />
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
            winding && "rotate-[16deg] motion-reduce:rotate-0",
            turn > 0 && "animate-hand-snap"
          )}
        />
      </button>
    </div>
  );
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
  /** We couldn't reach anyone to ask. */
  failed: boolean;
  onSnap: () => void;
};

export function HeroSnap({ costume, last, wearDate, turn, busy, winding, nobody, failed, onSnap }: HeroSnapProps) {
  const long = !nobody && !failed && (costume?.name.length ?? 0) > 20;
  const facts = failed
    ? "Check your connection, then snap again."
    : nobody
      ? "Try the day before or after."
      : costume
        ? snapFacts(costume, wearDate)
        : "";

  return (
    // Above the hem, so the curtain lifts behind the hand's wrist. Wound up, the hand can reach past the edge.
    <section aria-label="Tonight you could be" className="relative z-[6] hidden overflow-x-clip bg-coral md:block">
      <div className="shell shell-narrow flex justify-between gap-10 pb-3 pt-2">
        {/* Room for three lines and the facts, so a longer name doesn't push the buttons and photo about. */}
        <div className="flex min-w-0 max-w-[690px] flex-1 flex-col lg:min-h-[calc(clamp(50px,7.7vw,98px)*2.82+128px)]">
          <p
            aria-live="polite"
            aria-atomic="true"
            className={cn(
              "font-display m-0 text-balance",
              long ? "text-[clamp(42px,5.6vw,72px)]" : "text-[clamp(50px,7.7vw,98px)]",
              "leading-[.94]"
            )}
          >
            {failed ? (
              "The snap didn't land."
            ) : nobody ? (
              "Nobody's free that day."
            ) : costume ? (
              <>
                Snap! You&apos;re <NameIn key={turn}>{`${costume.name}.`}</NameIn>
              </>
            ) : (
              "Snap! You're…"
            )}
          </p>
          <p className="m-0 mt-5 min-h-7 text-pretty text-[19px] font-medium">{facts}</p>
          <div className="mt-auto flex min-h-20 flex-wrap items-end gap-3 pt-5">
            {costume ? (
              <Link
                href={costumeHref(costume.id, wearDate)}
                className={buttonVariants({ variant: "ink", size: "lg" })}
              >
                Rent this look
              </Link>
            ) : null}
            {/* Nothing to snap again until the first one has landed. */}
            {nobody || !(costume || failed) ? null : (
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
          className="hidden self-end lg:block"
        />
      </div>
    </section>
  );
}
