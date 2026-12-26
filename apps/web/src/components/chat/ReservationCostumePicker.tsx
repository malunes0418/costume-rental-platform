"use client";

import { useEffect, useState } from "react";
import { ImageIcon } from "@radix-ui/react-icons";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { resolveApiAsset } from "@/lib/assets";
import { cn } from "@/lib/utils";

export type ReservationCostumePickerItem = {
  id: number;
  name: string;
  image: string | null;
};

export type ReservationCostumePickerProps = {
  items: ReservationCostumePickerItem[];
  onSelect: (costumeId: number) => void;
  onClose: () => void;
  open: boolean;
};

export function ReservationCostumePicker({
  items,
  onSelect,
  onClose,
  open
}: ReservationCostumePickerProps) {
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!open) setPending(false);
  }, [open]);

  function handleSelect(costumeId: number) {
    if (pending) return;
    setPending(true);
    onSelect(costumeId);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        data-testid="reservation-costume-picker"
        overlayClassName="z-[210]"
        className="z-[210] max-w-md sm:rounded-xl"
      >
        <DialogHeader>
          <DialogTitle>Which costume?</DialogTitle>
          <DialogDescription>
            This reservation includes more than one costume. Choose which costume to message about.
          </DialogDescription>
        </DialogHeader>
        <ul className="grid max-h-[min(24rem,60vh)] gap-2 overflow-y-auto pr-1">
          {items.map((item) => {
            const src = item.image ? resolveApiAsset(item.image) : "";
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => handleSelect(item.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border border-border bg-card p-2.5 text-left transition-colors",
                    "hover:border-primary/30 hover:bg-brand-coral-soft/40",
                    "disabled:pointer-events-none disabled:opacity-60"
                  )}
                >
                  {src ? (
                    <img src={src} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground/30">
                      <ImageIcon className="size-5" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate font-display text-base font-semibold text-foreground">
                    {item.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
