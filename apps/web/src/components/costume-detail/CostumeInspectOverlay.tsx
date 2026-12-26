"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  Cross2Icon
} from "@radix-ui/react-icons";

import { Sparkle } from "@/components/brand/Sparkle";
import {
  Dialog,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { lookCaption, type GalleryImage } from "./lookCaption";

const MIN_SCALE = 1;
const MAX_SCALE = 4;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

interface CostumeInspectOverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  images: GalleryImage[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}

export function CostumeInspectOverlay({
  open,
  onOpenChange,
  images,
  selectedIndex,
  onSelect
}: CostumeInspectOverlayProps) {
  const [scale, setScale] = useState(MIN_SCALE);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [stageNode, setStageNode] = useState<HTMLDivElement | null>(null);
  const dragRef = useRef<{ pointerId: number; x: number; y: number; ox: number; oy: number } | null>(
    null
  );
  const pinchRef = useRef<{ distance: number; scale: number } | null>(null);
  const scaleRef = useRef(scale);
  const selectedThumbRef = useRef<HTMLButtonElement>(null);
  scaleRef.current = scale;

  const selectedImage = images[selectedIndex] ?? null;
  const canNavigate = images.length > 1;

  const resetView = useCallback(() => {
    setScale(MIN_SCALE);
    setOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    if (!open) return;
    resetView();
  }, [open, selectedIndex, resetView]);

  useEffect(() => {
    if (scale === MIN_SCALE) setOffset({ x: 0, y: 0 });
  }, [scale]);

  useEffect(() => {
    if (!open) return;
    selectedThumbRef.current?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [open, selectedIndex]);

  const stepLook = useCallback(
    (direction: -1 | 1) => {
      if (!canNavigate) return;
      const next = (selectedIndex + direction + images.length) % images.length;
      onSelect(next);
    },
    [canNavigate, images.length, onSelect, selectedIndex]
  );

  useEffect(() => {
    if (!open) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepLook(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepLook(1);
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, stepLook]);

  useEffect(() => {
    if (!open || !stageNode) return;

    function onWheel(event: WheelEvent) {
      event.preventDefault();
      setScale((current) => clamp(current + -event.deltaY * 0.0025, MIN_SCALE, MAX_SCALE));
    }

    function onNativeTouchStart(event: TouchEvent) {
      if (event.touches.length !== 2) return;
      const [a, b] = [event.touches[0], event.touches[1]];
      pinchRef.current = {
        distance: Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY),
        scale: scaleRef.current
      };
    }

    function onNativeTouchMove(event: TouchEvent) {
      if (event.touches.length !== 2 || !pinchRef.current) return;
      event.preventDefault();
      const [a, b] = [event.touches[0], event.touches[1]];
      const distance = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
      const nextScale = clamp(
        pinchRef.current.scale * (distance / pinchRef.current.distance),
        MIN_SCALE,
        MAX_SCALE
      );
      setScale(nextScale);
      if (nextScale === MIN_SCALE) setOffset({ x: 0, y: 0 });
    }

    function onNativeTouchEnd() {
      if (!pinchRef.current) return;
      pinchRef.current = null;
    }

    stageNode.addEventListener("wheel", onWheel, { passive: false });
    stageNode.addEventListener("touchstart", onNativeTouchStart, { passive: true });
    stageNode.addEventListener("touchmove", onNativeTouchMove, { passive: false });
    stageNode.addEventListener("touchend", onNativeTouchEnd);
    stageNode.addEventListener("touchcancel", onNativeTouchEnd);
    return () => {
      stageNode.removeEventListener("wheel", onWheel);
      stageNode.removeEventListener("touchstart", onNativeTouchStart);
      stageNode.removeEventListener("touchmove", onNativeTouchMove);
      stageNode.removeEventListener("touchend", onNativeTouchEnd);
      stageNode.removeEventListener("touchcancel", onNativeTouchEnd);
    };
  }, [open, stageNode]);

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || scale <= MIN_SCALE) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      ox: offset.x,
      oy: offset.y
    };
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setOffset({
      x: drag.ox + (event.clientX - drag.x),
      y: drag.oy + (event.clientY - drag.y)
    });
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
    }
  }

  function onDoubleClick() {
    if (scale > MIN_SCALE) {
      resetView();
      return;
    }
    setScale(2);
  }

  if (!selectedImage) return null;

  const caption = lookCaption(selectedIndex, images.length, selectedImage.isPrimary);
  const zoomLabel = `${scale.toFixed(1).replace(/\.0$/, "")}×`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay className="bg-[color-mix(in_oklch,var(--brand-ink)_88%,black)]" />
        <DialogPrimitive.Content className="costume-inspect-shell fixed inset-0 z-[110] flex h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col border-0 p-0 shadow-none outline-none">
          <DialogTitle className="sr-only">Inspect costume photos</DialogTitle>
          <DialogDescription className="sr-only">
            Scroll or pinch to zoom, drag to pan. Use arrow keys to change photos. Escape closes.
          </DialogDescription>

          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <p className="font-display text-[11px] font-semibold tracking-[0.18em] text-[oklch(0.94_0.012_60)]">
              {caption}
            </p>
            <div className="flex items-center gap-3">
              <span className="text-[11px] tabular-nums tracking-wide text-[oklch(0.80_0.12_80)]">
                {zoomLabel}
              </span>
              <DialogPrimitive.Close
                className="flex size-9 items-center justify-center rounded-full text-[oklch(0.94_0.012_60)] transition-opacity hover:bg-white/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
                aria-label="Close inspect view"
              >
                <Cross2Icon className="size-4" />
              </DialogPrimitive.Close>
            </div>
          </div>

          <div className="relative min-h-0 flex-1">
            {canNavigate ? (
              <button
                type="button"
                onClick={() => stepLook(-1)}
                className="absolute left-2 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-[oklch(0.94_0.012_60)] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold sm:left-4"
                aria-label="Previous photo"
              >
                <ChevronLeftIcon className="size-6" />
              </button>
            ) : null}

            <div
              ref={setStageNode}
              className={cn(
                "absolute inset-0 overflow-hidden",
                scale > MIN_SCALE ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
              )}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onDoubleClick={onDoubleClick}
            >
              <img
                src={selectedImage.src}
                alt={selectedImage.alt}
                draggable={false}
                className="pointer-events-none absolute left-1/2 top-1/2 max-h-[min(78dvh,52rem)] max-w-[min(92vw,56rem)] object-contain select-none"
                style={{
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) scale(${scale})`,
                  transformOrigin: "center center"
                }}
              />
            </div>

            {canNavigate ? (
              <button
                type="button"
                onClick={() => stepLook(1)}
                className="absolute right-2 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-[oklch(0.94_0.012_60)] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold sm:right-4"
                aria-label="Next photo"
              >
                <ChevronRightIcon className="size-6" />
              </button>
            ) : null}
          </div>

          <p className="px-4 pb-2 text-center text-[11px] tracking-wide text-[oklch(0.94_0.012_60/0.55)]">
            Drag to inspect · Scroll to zoom
          </p>

          {canNavigate ? (
            <div
              className="costume-inspect-filmstrip flex justify-center gap-2 overflow-x-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-1"
              role="tablist"
              aria-label="Costume photos"
            >
              {images.map((image, index) => (
                <button
                  key={`${image.src}-${index}`}
                  ref={index === selectedIndex ? selectedThumbRef : undefined}
                  type="button"
                  role="tab"
                  aria-selected={index === selectedIndex}
                  data-selected={index === selectedIndex}
                  onClick={() => onSelect(index)}
                  className={cn(
                    "relative shrink-0 overflow-hidden rounded-md border-2 bg-black/30 transition-opacity",
                    "aspect-[3/4] w-14 sm:w-16 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold",
                    index === selectedIndex
                      ? "border-primary opacity-100"
                      : "border-transparent opacity-55 hover:opacity-90"
                  )}
                  aria-label={`Inspect photo ${index + 1}`}
                >
                  <img src={image.src} alt="" className="h-full w-full object-cover" />
                  {index === selectedIndex ? (
                    <Sparkle size="sm" animated={false} className="absolute right-1 top-1" />
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
