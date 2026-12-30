"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useLayoutEffect } from "react";

import { SnapHand, SnapRays } from "@/components/snap/art";
import { costumeHref } from "@/components/snap/CostumeTile";
import { NameIn, SnapPrint } from "@/components/snap/SnapPrint";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatPeso } from "@/lib/money";
import { calculateCostumePrice } from "@/lib/pricing";
import { shopName } from "@/lib/shop";
import { arrive, throughSpark } from "@/lib/sparkDoor";
import { useSnap } from "@/lib/useSnap";
import { cn } from "@/lib/utils";
import { wearDayFrom, wordyDay } from "@/lib/wearDate";

/** The page is still opening through the spark until about here. */
const DOOR_MS = 650;

function Snap() {
  const router = useRouter();
  const params = useSearchParams();
  const wear = wearDayFrom(params.get("wear"));
  const size = params.get("size") ?? "";
  const category = params.get("category") ?? "";
  const { costume, last, turn, busy, winding, nobody, failed, snap } = useSnap(
    { wearDate: wear, size: size || undefined, category: category || undefined },
    DOOR_MS
  );

  useLayoutEffect(arrive, []);

  const home = `/?${new URLSearchParams({ wear, ...(size ? { size } : {}), ...(category ? { category } : {}) })}`;
  const heading = failed
    ? "The snap didn't land."
    : nobody
      ? "Nobody's free that day."
      : costume
        ? `Snap! You're ${costume.name}.`
        : "Snap! You're…";
  const long = heading.length > 30;

  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-coral text-ink">
      {/* What the spark opens and closes: see "data-door" in globals.css. */}
      <span className="fixed inset-0 -z-10 bg-gold motion-safe:[view-transition-name:snap-rim]" />
      <span className="fixed inset-0 -z-10 bg-coral motion-safe:[view-transition-name:snap-cloth]" />
      <div className="flex items-center justify-between px-5 pt-3 motion-safe:[view-transition-name:snap-bar]">
        <Link
          href={home}
          onClick={(event) => throughSpark(event, "close", () => router.push(home))}
          className="inline-flex min-h-11 items-center font-bold underline underline-offset-[5px]"
        >
          Close
        </Link>
        <span className="font-semibold">
          {wordyDay(wear)}, {size ? `size ${size}` : "any size"}
        </span>
      </div>
      {/* Room for three lines, so a longer name doesn't push the photo down. */}
      <div className="min-h-[calc(clamp(52px,15vw,96px)*2.82+12px)] px-5 pt-3 motion-safe:[view-transition-name:snap-words]">
        <h1
          aria-live="polite"
          aria-atomic="true"
          className={cn("m-0", long ? "text-[clamp(38px,11vw,72px)]" : "text-[clamp(52px,15vw,96px)]", "leading-[.94]")}
        >
          {costume && !failed && !nobody ? (
            <>
              Snap! You&apos;re <NameIn key={turn}>{`${costume.name}.`}</NameIn>
            </>
          ) : (
            heading
          )}
        </h1>
      </div>
      <div className="relative mx-auto mt-5 w-full max-w-[420px] flex-1 px-5 motion-safe:[view-transition-name:snap-print]">
        <SnapPrint costume={costume} last={last} turn={turn} className="ml-1 w-[min(66vw,262px)] p-2" />
        <SnapRays
          key={`rays-${turn}`}
          className={cn(
            "absolute left-[56%] top-0 h-[88px] w-[120px] origin-[60px_26px] transition-[scale] duration-150",
            winding ? "scale-0" : "animate-spark-pop"
          )}
        />
        <span className="absolute -bottom-6 right-1 [--wind-shift:-30px] [--wind:7deg] motion-safe:[view-transition-name:snap-hand]">
          <SnapHand
            key={`hand-${turn}`}
            className={cn(
              "h-[min(78vw,330px)] origin-[15%_100%] transition-[rotate,translate] duration-150 ease-(--ease-snap)",
              winding && "translate-x-(--wind-shift) rotate-(--wind) motion-reduce:translate-x-0 motion-reduce:rotate-0",
              turn > 0 && "animate-hand-snap"
            )}
          />
        </span>
      </div>
      <div className="relative z-10 rounded-t-[28px] motion-safe:[view-transition-name:snap-panel] bg-ink px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 text-white">
        <div className="mx-auto max-w-[520px]">
          {costume ? (
            <p className="m-0 flex items-start justify-between gap-4">
              <span>
                <strong className="block text-lg">{shopName(costume)}</strong>
                <span className="text-on-ink">
                  {costume.size ? `Size ${costume.size}, ` : ""}free on {wordyDay(wear)}
                </span>
              </span>
              <span className="text-right">
                <strong className="font-display block text-2xl font-normal">
                  {formatPeso(calculateCostumePrice(costume, 3).subtotal)}
                </strong>
                <span className="text-on-ink">for 3 days</span>
              </span>
            </p>
          ) : (
            <p className="m-0 min-h-[54px] text-on-ink">
              {failed
                ? "Check your connection, then snap again."
                : nobody
                  ? "Close this and pick another day."
                  : "Looking for someone who's free."}
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Button variant="paper" size="lg" className={cn("px-4", busy && "disabled:opacity-100")} onClick={snap} disabled={busy || nobody}>
              Snap again
            </Button>
            {costume ? (
              <Link href={costumeHref(costume.id, wear)} className={cn(buttonVariants({ size: "lg" }), "px-4")}>
                Rent it
              </Link>
            ) : (
              <Link href={home} className={cn(buttonVariants({ size: "lg" }), "px-4")}>
                See them all
              </Link>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function SnapPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-coral" />}>
      <Snap />
    </Suspense>
  );
}
