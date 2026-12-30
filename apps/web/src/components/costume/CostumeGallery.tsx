"use client";

import { useState, type ReactNode } from "react";

import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { PhotoViewer } from "@/components/costume/PhotoViewer";
import type { CostumeImage } from "@/lib/costumes";
import { photoLook } from "@/lib/photo";
import { cn } from "@/lib/utils";

type CostumeGalleryProps = {
  photos: CostumeImage[];
  name: string;
  /** "Ask the shop for more" under a lonely photo. */
  askForMore?: ReactNode;
  /** Whether it fits. Sits beside a single photo, and below a set. */
  fit: ReactNode;
  /** What's in the box and what the shop says. Goes across the page under a single photo. */
  about: ReactNode;
};

const SLOT_NAMES = {
  FRONT: "front",
  BACK: "back",
  CLOSE_UP: "close-up",
  EVERYTHING: "everything in the box"
} as const;

function photoName(photo: CostumeImage, index: number) {
  return photo.slot ? SLOT_NAMES[photo.slot] : `photo ${index + 1}`;
}

export function CostumeGallery({ photos, name, askForMore, fit, about }: CostumeGalleryProps) {
  const [viewing, setViewing] = useState<number | null>(null);
  const [main, ...others] = photos;
  const viewer = <PhotoViewer photos={photos} name={name} index={viewing} onChange={setViewing} />;

  if (!others.length) {
    const small = !main || photoLook(main).small;
    const ratio = main?.width && main.height ? main.width / main.height : 0.8;
    return (
      <div className="@container">
        <div className="grid grid-cols-1 items-start gap-x-10 gap-y-9 @lg:grid-cols-2">
          <div>
            <button
              type="button"
              disabled={!main}
              onClick={() => setViewing(0)}
              aria-label={`Open the photo of ${name}`}
              className={cn(
                "block w-full rounded-2xl border-0 bg-white p-1.5 sm:p-2.5",
                small ? "max-w-[310px] -rotate-2" : "max-w-[440px]"
              )}
            >
              {/* The frame follows the photo, so a wide or square one isn't padded out. */}
              <span className="relative block" style={{ aspectRatio: Math.min(Math.max(ratio, 0.7), 1.4) }}>
                <CostumePhoto
                  photo={main}
                  alt={`${name} costume`}
                  eager
                  className="absolute inset-0 aspect-auto h-full rounded-lg"
                />
              </span>
            </button>
            <p className="m-0 mt-4 text-[15px] text-muted-foreground">
              {!main ? "No photos yet." : small ? "One snap so far, and it's a small one." : "One snap so far."}
            </p>
            {askForMore}
          </div>
          {/* The top of this column clears the curved hem. */}
          <div className="@lg:pt-[120px]">{fit}</div>
          <div className="empty:hidden @lg:col-span-2">{about}</div>
        </div>
        {viewer}
      </div>
    );
  }

  const side = others.slice(0, 2);
  const bites = ["bite", "bite-bottom"];

  return (
    <div className="@container grid grid-cols-1 gap-10">
      <div className="grid grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)] gap-3">
        <button
          type="button"
          onClick={() => setViewing(0)}
          aria-label={`Open the ${photoName(main, 0)} photo of ${name}`}
          className="block rounded-2xl border-0 bg-white p-1.5 sm:p-2.5"
        >
          <CostumePhoto photo={main} alt={`${name} costume`} eager className="aspect-[3/4] rounded-lg" />
        </button>
        <div
          className={cn(
            "grid gap-3 pb-1.5 pt-20 sm:pb-2.5 sm:pt-[72px]",
            side.length === 1 ? "grid-rows-1" : "grid-rows-2"
          )}
        >
          {side.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setViewing(index + 1)}
              aria-label={`Open the ${photoName(photo, index + 1)} photo of ${name}`}
              className="relative block rounded-xl border-0 bg-transparent p-0"
            >
              <CostumePhoto
                photo={photo}
                alt=""
                eager
                className={cn("absolute inset-0 aspect-auto h-full", bites[index])}
              />
              {index === 1 && photos.length > 3 ? (
                <span className="absolute bottom-3 right-3 rounded-full bg-ink px-3.5 py-1.5 text-[15px] font-bold text-white">
                  {photos.length - 3} more
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-x-10 gap-y-9 @lg:grid-cols-2">
        <div>{fit}</div>
        <div className="empty:hidden">{about}</div>
      </div>
      {viewer}
    </div>
  );
}
