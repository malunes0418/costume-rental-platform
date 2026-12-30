"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { SnapHand, SnapRays } from "@/components/snap/art";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { costumeHref } from "@/components/snap/CostumeTile";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatPeso } from "@/lib/money";
import { mainPhoto } from "@/lib/photo";
import { calculateCostumePrice } from "@/lib/pricing";
import { shopName } from "@/lib/shop";
import { useSnap } from "@/lib/useSnap";
import { cn } from "@/lib/utils";
import { wearDayFrom, wordyDay } from "@/lib/wearDate";

function Snap() {
  const params = useSearchParams();
  const wear = wearDayFrom(params.get("wear"));
  const size = params.get("size") ?? "";
  const category = params.get("category") ?? "";
  const { costume, turn, busy, nobody, failed, snap } = useSnap({
    wearDate: wear,
    size: size || undefined,
    category: category || undefined
  });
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
    <main className="flex min-h-dvh flex-col overflow-hidden bg-coral text-ink">
      <div className="flex items-center justify-between px-5 pt-3">
        <Link href={home} className="inline-flex min-h-11 items-center font-bold underline underline-offset-[5px]">
          Close
        </Link>
        <span className="font-semibold">
          {wordyDay(wear)}, {size ? `size ${size}` : "any size"}
        </span>
      </div>
      <h1
        aria-live="polite"
        className={cn("m-0 px-5 pt-3", long ? "text-[clamp(38px,11vw,72px)]" : "text-[clamp(52px,15vw,96px)]", "leading-[.94]")}
      >
        {heading}
      </h1>
      <div className="relative mx-auto mt-5 w-full max-w-[420px] flex-1 px-5">
        <div
          key={`photo-${turn}`}
          className="ml-1 w-[min(66vw,262px)] -rotate-3 animate-photo-snap rounded-[14px] bg-white p-2"
        >
          {costume ? (
            <CostumePhoto photo={mainPhoto(costume)} alt={`${costume.name} costume`} eager className="rounded-md" />
          ) : (
            <span className="block aspect-[4/5] rounded-md bg-coral-hover" />
          )}
        </div>
        <SnapRays
          key={`rays-${turn}`}
          className="absolute left-[56%] top-0 h-[88px] w-[120px] origin-[60px_26px] animate-spark-pop"
        />
        <SnapHand
          key={`hand-${turn}`}
          className="absolute -bottom-6 right-1 h-[min(78vw,330px)] origin-[15%_100%] animate-hand-snap"
        />
      </div>
      <div className="relative z-10 rounded-t-[28px] bg-ink px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 text-white">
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
            <p className="m-0 text-on-ink">{nobody ? "Close this and pick another day." : "Looking for someone who's free."}</p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Button variant="paper" size="lg" className="px-4" onClick={snap} disabled={busy || nobody}>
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
