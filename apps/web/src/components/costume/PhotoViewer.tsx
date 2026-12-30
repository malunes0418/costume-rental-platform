"use client";

import Image from "next/image";

import { ArrowIcon } from "@/components/snap/icons";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { resolveApiAsset } from "@/lib/assets";
import type { CostumeImage } from "@/lib/costumes";

type PhotoViewerProps = {
  photos: Pick<CostumeImage, "id" | "image_url">[];
  name: string;
  index: number | null;
  onChange: (index: number | null) => void;
};

/** Every photo the shop posted, uncropped. */
export function PhotoViewer({ photos, name, index, onChange }: PhotoViewerProps) {
  const open = index !== null && Boolean(photos[index]);
  const at = index ?? 0;
  const step = (by: number) => onChange((at + by + photos.length) % photos.length);

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onChange(null))}>
      <DialogContent
        className="max-w-[min(1000px,calc(100vw-32px))] bg-ink text-white [&>button]:text-white [&>button]:hover:bg-ink-soft"
        aria-describedby={undefined}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") step(1);
          if (event.key === "ArrowLeft") step(-1);
        }}
      >
        <DialogTitle className="pr-12 text-2xl">{name}</DialogTitle>
        {open ? (
          <div className="relative h-[min(76dvh,820px)]">
            <Image
              src={resolveApiAsset(photos[at].image_url)}
              alt={`${name} costume, photo ${at + 1} of ${photos.length}`}
              fill
              unoptimized
              className="object-contain"
            />
          </div>
        ) : null}
        {photos.length > 1 ? (
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => step(-1)}
              className="grid size-12 place-items-center rounded-full border-0 bg-ink-soft hover:bg-coral hover:text-ink"
            >
              <ArrowIcon back />
            </button>
            <span aria-live="polite">
              {at + 1} of {photos.length}
            </span>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => step(1)}
              className="grid size-12 place-items-center rounded-full border-0 bg-ink-soft hover:bg-coral hover:text-ink"
            >
              <ArrowIcon />
            </button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
