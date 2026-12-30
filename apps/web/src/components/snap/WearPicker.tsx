"use client";

import { MinusIcon, PlusIcon } from "@radix-ui/react-icons";

import { WearCalendar, isWearable } from "@/components/snap/WearCalendar";
import { cn } from "@/lib/utils";
import type { IsoDay } from "@/lib/wearDate";

export const MAX_WEAR_DAYS = 14;

type WearPickerProps = {
  wear: IsoDay;
  wearDays: number;
  takenDays: ReadonlySet<IsoDay>;
  onPick: (day: IsoDay) => void;
  onWearDays: (days: number) => void;
  onInk?: boolean;
};

/** How many days in a row you wear it. Stops where the next day is booked. */
export function WearDays({
  wear,
  wearDays,
  takenDays,
  onWearDays,
  onInk = false
}: Pick<WearPickerProps, "wear" | "wearDays" | "takenDays" | "onWearDays" | "onInk">) {
  const stepper = cn(
    "grid size-11 place-items-center rounded-full border-0 p-0 disabled:opacity-40",
    onInk ? "bg-ink-soft hover:enabled:bg-coral hover:enabled:text-ink" : "bg-tile hover:enabled:bg-tile-hover"
  );

  return (
    <div className="flex items-center justify-between gap-3">
      <span>Wearing it for</span>
      <span className="flex items-center gap-2">
        <button
          type="button"
          aria-label="One day less"
          disabled={wearDays <= 1}
          onClick={() => onWearDays(wearDays - 1)}
          className={stepper}
        >
          <MinusIcon aria-hidden="true" className="size-5" />
        </button>
        <strong aria-live="polite" className="min-w-[58px] text-center">
          {wearDays} {wearDays === 1 ? "day" : "days"}
        </strong>
        <button
          type="button"
          aria-label="One day more"
          disabled={wearDays >= MAX_WEAR_DAYS || !isWearable(wear, takenDays, wearDays + 1)}
          onClick={() => onWearDays(wearDays + 1)}
          className={stepper}
        >
          <PlusIcon aria-hidden="true" className="size-5" />
        </button>
      </span>
    </div>
  );
}

/** The calendar plus how many days in a row you wear it. */
export function WearPicker({ wear, wearDays, takenDays, onPick, onWearDays, onInk = false }: WearPickerProps) {
  return (
    <div className="grid gap-3">
      <WearCalendar value={wear} length={wearDays} onPick={onPick} takenDays={takenDays} onInk={onInk} />
      <WearDays wear={wear} wearDays={wearDays} takenDays={takenDays} onWearDays={onWearDays} onInk={onInk} />
    </div>
  );
}
