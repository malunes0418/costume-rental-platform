"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon, MagnifyingGlassIcon } from "@radix-ui/react-icons";

import { Sparkle } from "@/components/brand/Sparkle";
import { WishlistButton } from "@/components/WishlistButton";
import { cn } from "@/lib/utils";

import { CostumeInspectOverlay } from "./CostumeInspectOverlay";
import { lookCaption, type GalleryImage } from "./lookCaption";

interface CostumeStageGalleryProps {
  images: GalleryImage[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  costumeId: number;
  ownerId?: number | null;
  isWishlisted: boolean;
  isOwnCostume: boolean;
}

export function CostumeStageGallery({
  images,
  selectedIndex,
  onSelect,
  costumeId,
  ownerId,
  isWishlisted,
  isOwnCostume
}: CostumeStageGalleryProps) {
  const [inspectOpen, setInspectOpen] = useState(false);
  const selectedThumbRef = useRef<HTMLButtonElement>(null);
  const swipeRef = useRef<{ x: number; swiped: boolean } | null>(null);
  const selectedImage = images[selectedIndex] ?? null;

  useEffect(() => {
    selectedThumbRef.current?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest"
    });
  }, [selectedIndex]);

  function stepLook(direction: -1 | 1) {
    if (images.length <= 1) return;
    const next = (selectedIndex + direction + images.length) % images.length;
    onSelect(next);
  }

  function openInspect() {
    if (!selectedImage) return;
    setInspectOpen(true);
  }

  return (
    <div className="space-y-3">
      <div className="relative min-w-0">
        <div className="costume-stage costume-stage-frame relative h-[min(52vh,26rem)] w-full sm:h-[min(58vh,32rem)] xl:h-[min(68vh,40rem)]">
          {selectedImage ? (
            <button
              type="button"
              onClick={(event) => {
                if (swipeRef.current?.swiped) {
                  event.preventDefault();
                  return;
                }
                openInspect();
              }}
              onPointerDown={(event) => {
                swipeRef.current = { x: event.clientX, swiped: false };
              }}
              onPointerMove={(event) => {
                const swipe = swipeRef.current;
                if (!swipe) return;
                const dx = event.clientX - swipe.x;
                if (Math.abs(dx) > 40) swipe.swiped = true;
              }}
              onPointerUp={(event) => {
                const swipe = swipeRef.current;
                if (!swipe) return;
                const dx = event.clientX - swipe.x;
                if (dx > 56) stepLook(-1);
                else if (dx < -56) stepLook(1);
              }}
              onPointerCancel={() => {
                swipeRef.current = null;
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowLeft") {
                  event.preventDefault();
                  stepLook(-1);
                } else if (event.key === "ArrowRight") {
                  event.preventDefault();
                  stepLook(1);
                }
              }}
              className="absolute inset-0 cursor-zoom-in touch-pan-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-gold"
              aria-label={`Inspect ${lookCaption(selectedIndex, images.length, selectedImage.isPrimary)}`}
            >
              <img
                src={selectedImage.src}
                alt={selectedImage.alt}
                className="absolute inset-0 h-full w-full object-contain"
              />
            </button>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-[oklch(0.94_0.012_60/0.4)]">
              <ImageIcon className="size-12" aria-hidden="true" />
              <span className="text-sm">No photos yet</span>
            </div>
          )}

          <div className="costume-stage-spotlight absolute inset-0" aria-hidden="true" />
          <div className="costume-stage-curtain costume-stage-curtain--left absolute inset-y-0 left-0 w-16 sm:w-24" />
          <div className="costume-stage-curtain costume-stage-curtain--right absolute inset-y-0 right-0 w-16 sm:w-24" />
          <div className="costume-stage-line" aria-hidden="true" />

          {!isOwnCostume ? (
            <div className="absolute right-3 top-3 z-10">
              <WishlistButton
                costumeId={costumeId}
                ownerId={ownerId ?? 0}
                initialSaved={isWishlisted}
                size="md"
                variant="heart"
                className="size-10 rounded-full border-border bg-card"
              />
            </div>
          ) : null}

          {selectedImage ? (
            <span className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-full bg-[color-mix(in_oklch,var(--brand-ink)_72%,transparent)] px-2.5 py-1 text-[11px] font-medium text-[oklch(0.94_0.012_60)]">
              {lookCaption(selectedIndex, images.length, selectedImage.isPrimary)}
            </span>
          ) : null}

          {selectedImage ? (
            <button
              type="button"
              onClick={openInspect}
              className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_oklch,var(--brand-ink)_72%,transparent)] px-2.5 py-1 text-[11px] font-medium text-[oklch(0.94_0.012_60)] transition-colors hover:bg-[color-mix(in_oklch,var(--brand-ink)_55%,white)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            >
              <MagnifyingGlassIcon className="size-3.5" aria-hidden="true" />
              View photo
            </button>
          ) : null}
        </div>
      </div>

      {images.length > 1 ? (
        <div
          className="costume-filmstrip flex gap-2 overflow-x-auto pb-0.5"
          role="tablist"
          aria-label="Costume photos"
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              stepLook(-1);
            } else if (event.key === "ArrowRight") {
              event.preventDefault();
              stepLook(1);
            }
          }}
        >
          {images.map((image, index) => (
            <button
              key={`${image.src}-${index}`}
              ref={index === selectedIndex ? selectedThumbRef : undefined}
              type="button"
              role="tab"
              onClick={() => onSelect(index)}
              data-selected={index === selectedIndex}
              className={cn(
                "relative shrink-0 overflow-hidden rounded-md border-2 bg-muted/70 transition-opacity",
                "aspect-[3/4] w-16 sm:w-[4.5rem]",
                index === selectedIndex
                  ? "border-primary ring-2 ring-primary opacity-100"
                  : "border-transparent opacity-70 hover:opacity-100"
              )}
              aria-label={`View ${lookCaption(index, images.length, image.isPrimary)}`}
              aria-selected={index === selectedIndex}
            >
              <img src={image.src} alt="" className="h-full w-full object-cover" />
              {index === selectedIndex ? (
                <Sparkle size="sm" animated={false} className="absolute right-1 top-1" />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      <CostumeInspectOverlay
        open={inspectOpen}
        onOpenChange={setInspectOpen}
        images={images}
        selectedIndex={selectedIndex}
        onSelect={onSelect}
      />
    </div>
  );
}
