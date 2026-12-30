"use client";

import Image from "next/image";
import { useState } from "react";

import { SnapHand } from "@/components/snap/art";
import { resolveApiAsset } from "@/lib/assets";
import type { CostumeImage } from "@/lib/costumes";
import { photoLook, type PhotoShape } from "@/lib/photo";
import { cn } from "@/lib/utils";

type CostumePhotoProps = {
  photo?: Pick<CostumeImage, "image_url" | "width" | "height"> | null;
  alt: string;
  className?: string;
  /** Loads straight away instead of when scrolled to. */
  eager?: boolean;
  /** Fade a costume that is already booked. */
  faded?: boolean;
};

/**
 * Shows the whole costume. When the photo doesn't suit the frame, the gap is filled with a
 * softened copy of the same photo, so small, square and sideways pictures still look placed.
 */
export function CostumePhoto({ photo, alt, className, eager = false, faded = false }: CostumePhotoProps) {
  const [measured, setMeasured] = useState<{ url: string; shape: PhotoShape } | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const url = photo?.image_url ?? "";
  const known = photo?.width && photo?.height ? photo : null;
  const look = photoLook(known ?? (measured?.url === url ? measured.shape : {}));
  const src = url && failedUrl !== url ? resolveApiAsset(url) : null;

  return (
    <span
      className={cn("relative isolate block aspect-[4/5] overflow-hidden rounded-xl bg-tile", className)}
    >
      {src ? (
        <>
          {look.fit === "contain" ? (
            <Image
              src={src}
              alt=""
              fill
              unoptimized
              loading={eager ? "eager" : "lazy"}
              className="scale-[1.3] object-cover opacity-75 blur-xl"
            />
          ) : null}
          <Image
            src={src}
            alt={alt}
            fill
            unoptimized
            loading={eager ? "eager" : "lazy"}
            style={{ objectFit: look.fit, objectPosition: look.position }}
            className={cn("transition-opacity", faded && "opacity-40")}
            onLoad={(event) => {
              if (known) return;
              const { naturalWidth: width, naturalHeight: height } = event.currentTarget;
              setMeasured({ url, shape: { width, height } });
            }}
            onError={() => setFailedUrl(url)}
          />
          <span className="pointer-events-none absolute inset-0 bg-ink/[0.04]" />
        </>
      ) : (
        <span role="img" aria-label={`${alt}, no photo yet`} className="grid h-full place-items-center">
          <SnapHand className="h-2/5 max-h-24 text-[#cfc9d5]" />
        </span>
      )}
    </span>
  );
}
