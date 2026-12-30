"use client";

import { CostumePhoto } from "@/components/snap/CostumePhoto";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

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

/** Older bookings can hold several costumes, and each has its own chat. */
export function ReservationCostumePicker({ items, onSelect, onClose, open }: ReservationCostumePickerProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent data-testid="reservation-costume-picker" overlayClassName="z-[210]" className="z-[210] max-w-md">
        <DialogHeader>
          <DialogTitle>Which costume?</DialogTitle>
          <DialogDescription>This booking has more than one, and each has its own chat.</DialogDescription>
        </DialogHeader>
        <ul className="m-0 grid list-none gap-2 p-0">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSelect(item.id)}
                className="grid w-full grid-cols-[56px_minmax(0,1fr)] items-center gap-4 rounded-[20px] border-0 bg-tile p-2.5 text-left hover:bg-tile-hover"
              >
                <CostumePhoto photo={{ image_url: item.image ?? "" }} alt="" className="rounded-lg" />
                <span className="font-display truncate text-xl">{item.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
