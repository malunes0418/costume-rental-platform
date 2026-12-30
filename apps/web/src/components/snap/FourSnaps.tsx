"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";

import { SnapHand, Sparkle } from "@/components/snap/art";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { resolveApiAsset } from "@/lib/assets";
import type { ReservationFulfillment } from "@/lib/fulfillment";
import type { Side } from "@/lib/bookingStatus";
import { cn } from "@/lib/utils";
import { chipDay, snapTime, type Trip } from "@/lib/wearDate";

export type SnapKey = "packed" | "arrived" | "sentBack" | "returned";

export type Snap = {
  key: SnapKey;
  title: string;
  by: Side;
  url: string | null;
  at: string | null;
  /** When nobody has taken it yet. */
  due: string | null;
};

export const SNAP_TITLES: Record<SnapKey, string> = {
  packed: "Packed",
  arrived: "Arrived",
  sentBack: "Sent back",
  returned: "Returned"
};

export function snapsFor(plan: ReservationFulfillment | null | undefined, trip: Trip | null): Snap[] {
  const day = (value: string | undefined) => (value ? chipDay(value) : null);
  return [
    { key: "packed", by: "SHOP", url: plan?.outbound_dispatch_proof_url, at: plan?.outbound_dispatched_at, due: day(trip?.arrives) },
    { key: "arrived", by: "RENTER", url: plan?.renter_received_proof_url, at: plan?.renter_received_at, due: "before it's worn" },
    { key: "sentBack", by: "RENTER", url: plan?.return_initiated_proof_url, at: plan?.return_initiated_at, due: day(trip?.sendBack) },
    { key: "returned", by: "SHOP", url: plan?.vendor_return_proof_url, at: plan?.vendor_return_received_at, due: day(trip?.sendBack) }
  ].map((snap) => ({
    ...snap,
    key: snap.key as SnapKey,
    by: snap.by as Side,
    title: SNAP_TITLES[snap.key as SnapKey],
    url: snap.url ?? null,
    at: snap.at ?? null
  }));
}

type FourSnapsProps = {
  snaps: Snap[];
  /** What to call each side, from the point of view of whoever is looking. */
  names: Record<Side, string>;
  /** The snap this person can take right now. */
  next?: SnapKey | null;
  onTake?: () => void;
  className?: string;
};

/** From the fingertips of the hand that was in this slot. */
const SLOT_SPARK = {
  "--spark-x": "52%",
  "--spark-y": "26%",
  "--spark-to": "clamp(800px, 130vw, 1250px)",
  "--spark-trail": "0ms"
} as CSSProperties;

type SnapSlotProps = { snap: Snap; onOpen: () => void; onTake?: () => void };

/** The photo, the way to take it, or a space for it. */
function SnapSlot({ snap, onOpen, onTake }: SnapSlotProps) {
  // A photo that comes in while you're looking opens out of the gold. The rest are just there.
  const [empty] = useState(!snap.url);
  const [ready, setReady] = useState(false);

  if (snap.url) {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open the ${snap.title.toLowerCase()} photo`}
        className={cn(
          "relative block aspect-[4/5] w-full overflow-hidden rounded-xl border-0 p-0",
          empty ? "bg-gold" : "bg-tile"
        )}
      >
        <span
          style={empty ? { ...SLOT_SPARK, animationPlayState: ready ? "running" : "paused" } : undefined}
          className={cn("absolute inset-0 bg-tile", empty && "spark-iris spark-iris-look")}
        >
          <Image
            src={resolveApiAsset(snap.url)}
            alt=""
            fill
            unoptimized
            loading={empty ? "eager" : "lazy"}
            onLoad={() => setReady(true)}
            onError={() => setReady(true)}
            className="object-cover"
          />
        </span>
      </button>
    );
  }
  if (onTake) {
    return (
      <button
        type="button"
        onClick={onTake}
        className="grid aspect-[4/5] w-full place-content-center justify-items-center gap-3 rounded-xl border-0 bg-gold p-3 text-[17px] font-bold"
      >
        <SnapHand className="h-[70px]" />
        Add your snap
      </button>
    );
  }
  return (
    <div className="grid aspect-[4/5] place-content-center rounded-xl bg-tile">
      <Sparkle className="size-[34px] text-[#cfc9d5]" />
      {snap.at ? <span className="sr-only">No photo</span> : null}
    </div>
  );
}

/** A photo at every handover, so everyone can see when something broke. */
export function FourSnaps({ snaps, names, next = null, onTake, className }: FourSnapsProps) {
  const [open, setOpen] = useState<Snap | null>(null);

  return (
    <>
      <ol className={cn("m-0 grid list-none grid-cols-2 gap-x-3.5 gap-y-6 p-0 lg:grid-cols-4", className)}>
        {snaps.map((snap) => (
          <li key={snap.key} className="min-w-0">
            <SnapSlot
              snap={snap}
              onOpen={() => setOpen(snap)}
              onTake={next === snap.key ? onTake : undefined}
            />
            <h3 className="m-0 pt-2.5 text-[21px]">{snap.title}</h3>
            <p className="m-0 break-words text-muted-foreground">
              {names[snap.by]}
              {snap.at ? `, ${snapTime(snap.at)}` : snap.due ? `, ${snap.due}` : ""}
            </p>
          </li>
        ))}
      </ol>
      <Dialog open={Boolean(open)} onOpenChange={(isOpen) => (isOpen ? undefined : setOpen(null))}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{open?.title}</DialogTitle>
            <DialogDescription>
              {open ? `Taken by ${names[open.by] === "You" ? "you" : names[open.by]}${open.at ? `, ${snapTime(open.at)}` : ""}` : null}
            </DialogDescription>
          </DialogHeader>
          {open?.url ? (
            <span className="relative block h-[min(70vh,760px)] rounded-2xl bg-tile">
              <Image src={resolveApiAsset(open.url)} alt={`${open.title} photo`} fill unoptimized className="object-contain" />
            </span>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
