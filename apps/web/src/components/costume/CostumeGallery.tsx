"use client";

import { useState, type ReactNode } from "react";

import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { PhotoViewer } from "@/components/costume/PhotoViewer";
import { resolveApiAsset } from "@/lib/assets";
import type { CostumeImage } from "@/lib/costumes";
import { photoLook } from "@/lib/photo";
import { cn } from "@/lib/utils";

type CostumeGalleryProps = {
  photos: CostumeImage[];
  name: string;
  /** "Ask the shop for more" under a lonely photo. */
  askForMore?: ReactNode;
  /** The facts sit beside a small photo and below a big one. */
  children: ReactNode;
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

export function CostumeGallery({ photos, name, askForMore, children }: CostumeGalleryProps) {
  const [viewing, setViewing] = useState<number | null>(null);
  const [main, ...others] = photos;
  const look = photoLook(main ?? {});
  const viewer = <PhotoViewer photos={photos} name={name} index={viewing} onChange={setViewing} />;

  const lonely = others.length === 0 && (look.small || look.fit === "contain");
  if (lonely) {
    const ratio = main?.width && main.height ? main.width / main.height : 0.8;
    return (
      <div className="grid items-start gap-9 md:grid-cols-[minmax(0,310px)_minmax(0,1fr)]">
        <div>
          <button
            type="button"
            disabled={!main}
            onClick={() => setViewing(0)}
            aria-label={`Open the photo of ${name}`}
            className="block w-full max-w-[310px] -rotate-2 rounded-2xl border-0 bg-white p-2.5"
          >
            <span className="relative block" style={{ aspectRatio: Math.min(Math.max(ratio, 0.6), 1.4) }}>
              <CostumePhoto
                photo={main}
                alt={`${name} costume`}
                eager
                className="absolute inset-0 aspect-auto h-full rounded-md"
              />
            </span>
          </button>
          <p className="m-0 mt-[18px] text-[15px] text-muted-foreground">
            {!main ? "No photos yet." : look.small ? "One snap so far, and it's a small one." : "One snap so far."}
          </p>
          {askForMore}
        </div>
        <div className="grid gap-8 md:pt-[120px]">{children}</div>
        {viewer}
      </div>
    );
  }

  const side = others.slice(0, 2);
  const crops = [
    { label: "top", size: "300% auto", position: "50% 2%" },
    { label: "middle", size: "230% auto", position: "50% 34%" }
  ];
  const bites = ["bite", "bite-bottom"];

  return (
    <>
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
          {side.length
            ? side.map((photo, index) => (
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
              ))
            : crops.map((crop, index) => (
                <span
                  key={crop.label}
                  role="img"
                  aria-label={`The ${crop.label} of the ${name} costume, closer`}
                  className={cn("rounded-xl bg-tile bg-no-repeat", bites[index])}
                  style={{
                    backgroundImage: `url("${resolveApiAsset(main.image_url)}")`,
                    backgroundSize: crop.size,
                    backgroundPosition: crop.position
                  }}
                />
              ))}
        </div>
      </div>
      <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">{children}</div>
      {viewer}
    </>
  );
}
