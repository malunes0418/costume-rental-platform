"use client";

import Image from "next/image";
import { useState } from "react";

import { Sparkle } from "@/components/snap/art";
import type { SnapKey } from "@/components/snap/FourSnaps";
import { SNAP_TITLES } from "@/components/snap/FourSnaps";
import { resolveApiAsset } from "@/lib/assets";
import type { Dispute, DisputePhoto } from "@/lib/disputes";
import { cn } from "@/lib/utils";
import { snapTime } from "@/lib/wearDate";

const KEYS: Record<DisputePhoto["type"], SnapKey> = {
  outbound_dispatch: "packed",
  renter_received: "arrived",
  return_initiated: "sentBack",
  vendor_return: "returned"
};

/** One snap large and all four below, so two moments are a tap apart. */
export function SnapCompare({ dispute }: { dispute: Dispute }) {
  const taken = dispute.photos.filter((photo) => photo.url);
  const [picked, setPicked] = useState<DisputePhoto["type"] | null>(null);
  const shown = taken.find((photo) => photo.type === picked) ?? taken.at(-1) ?? null;
  const nameOf = (photo: DisputePhoto) =>
    (photo.by === "RENTER" ? dispute.renter.name : dispute.shop.name) ?? (photo.by === "RENTER" ? "The renter" : "The shop");

  return (
    <div className="grid grid-cols-1 gap-5">
      {shown?.url ? (
        <figure className="m-0">
          <a
            href={resolveApiAsset(shown.url)}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open the ${SNAP_TITLES[KEYS[shown.type]].toLowerCase()} photo at full size`}
            className="relative block h-[clamp(320px,50vw,540px)] overflow-hidden rounded-3xl bg-tile"
          >
            <Image src={resolveApiAsset(shown.url)} alt="" fill unoptimized className="object-contain" />
          </a>
          <figcaption className="pt-3.5" aria-live="polite">
            <strong className="font-display block text-2xl font-normal">{SNAP_TITLES[KEYS[shown.type]]}</strong>
            {nameOf(shown)}
            {shown.at ? `, ${snapTime(shown.at)}` : ""}
          </figcaption>
        </figure>
      ) : (
        <p className="m-0 rounded-3xl bg-tile px-6 py-10 text-lg">Nobody added a snap to this rental.</p>
      )}
      <ul className="m-0 grid list-none grid-cols-4 gap-2 p-0 sm:gap-3">
        {dispute.photos.map((photo) => {
          const title = SNAP_TITLES[KEYS[photo.type]];
          const on = photo === shown;
          return (
            <li key={photo.type} className="min-w-0">
              {photo.url ? (
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`Show ${title.toLowerCase()}`}
                  onClick={() => setPicked(photo.type)}
                  className={cn(
                    "relative block aspect-[4/5] w-full overflow-hidden rounded-xl border-0 bg-tile p-0",
                    on && "ring-4 ring-coral ring-offset-2"
                  )}
                >
                  <Image src={resolveApiAsset(photo.url)} alt="" fill unoptimized className="object-cover" />
                </button>
              ) : (
                <span className="grid aspect-[4/5] place-content-center rounded-xl bg-tile">
                  <Sparkle className="size-7 text-[#cfc9d5]" />
                </span>
              )}
              <strong className="block pt-2 text-sm sm:text-base">{title}</strong>
              {photo.url ? null : <span className="text-sm text-muted-foreground">No snap</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
