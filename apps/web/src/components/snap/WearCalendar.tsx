"use client";

import { useState } from "react";

import { ArrowIcon } from "@/components/snap/icons";
import { cn } from "@/lib/utils";
import {
  WEEKDAYS,
  addDays,
  firstWearDay,
  fullDay,
  manilaToday,
  monthGrid,
  monthOf,
  monthTitle,
  shiftMonth,
  type IsoDay
} from "@/lib/wearDate";

type WearCalendarProps = {
  value: IsoDay;
  onPick: (day: IsoDay) => void;
  /** How many days in a row it's worn. */
  length?: number;
  /** Days with no costume left. A wear day needs the days on both sides free as well. */
  takenDays?: ReadonlySet<IsoDay>;
  onInk?: boolean;
  className?: string;
};

export function isWearable(
  day: IsoDay,
  taken?: ReadonlySet<IsoDay>,
  length = 1,
  today: IsoDay = manilaToday()
) {
  if (day < firstWearDay(today)) return false;
  if (!taken) return true;
  for (let offset = -1; offset <= length; offset++) {
    if (taken.has(addDays(day, offset))) return false;
  }
  return true;
}

/** Pick the day you wear it. The day before and after are tinted: that's the courier. */
export function WearCalendar({ value, onPick, length = 1, takenDays, onInk = false, className }: WearCalendarProps) {
  const today = manilaToday();
  const [moved, setMoved] = useState<{ from: IsoDay; by: number }>({ from: value, by: 0 });
  // Following the chosen day: a new value snaps the calendar back to its month.
  const month = shiftMonth(monthOf(value), moved.from === value ? moved.by : 0);
  const thisMonth = monthOf(today);
  const atStart = month.year === thisMonth.year && month.month === thisMonth.month;
  const title = monthTitle(month);

  const arrow = (by: number, label: string, disabled = false) => (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={() => setMoved({ from: value, by: (moved.from === value ? moved.by : 0) + by })}
      className={cn(
        "grid size-11 place-items-center rounded-full border-0 bg-transparent disabled:opacity-30",
        onInk ? "hover:enabled:bg-ink-soft" : "hover:enabled:bg-tile"
      )}
    >
      <ArrowIcon back={by < 0} className="size-5" />
    </button>
  );

  return (
    <div data-slot="calendar" className={className}>
      <div className="flex items-center justify-between">
        <span aria-live="polite" className="font-semibold">
          {title}
        </span>
        <span className="-mr-2 flex">
          {arrow(-1, "Previous month", atStart)}
          {arrow(1, "Next month")}
        </span>
      </div>
      <div className="grid grid-cols-7 text-center">
        {WEEKDAYS.map((day) => (
          <span key={day} className={cn("pb-1 text-[13px]", onInk ? "text-on-ink" : "text-muted-foreground")}>
            {day}
          </span>
        ))}
        {monthGrid(month).map((day, index) => {
          if (!day) return <span key={`blank-${index}`} />;
          const lastWorn = addDays(value, length - 1);
          const chosen = day >= value && day <= lastWorn;
          const before = day === addDays(value, -1);
          const near = before || day === addDays(lastWorn, 1);
          const open = isWearable(day, takenDays, length, today);
          return (
            <span
              key={day}
              className={cn(
                "my-px grid place-items-center",
                near && (onInk ? "bg-[#4b4330]" : "bg-near"),
                near && (before ? "rounded-l-full" : "rounded-r-full")
              )}
            >
              <button
                type="button"
                data-day={day}
                aria-label={`${fullDay(day)}${open ? "" : ", not free"}`}
                aria-pressed={chosen}
                disabled={!open && day !== value}
                onClick={() => onPick(day)}
                className={cn(
                  "grid size-11 max-w-full place-items-center rounded-full border-0 bg-transparent font-semibold outline-offset-0",
                  chosen
                    ? onInk
                      ? "bg-gold text-ink"
                      : "bg-ink text-white"
                    : open
                      ? onInk
                        ? "hover:bg-ink-soft"
                        : "hover:bg-tile"
                      : cn("font-normal line-through", onInk ? "text-[#8e8896]" : "text-[#7c7784]")
                )}
              >
                {Number(day.slice(8))}
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
}
