"use client";

import Link from "next/link";
import { useState } from "react";

import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { Button } from "@/components/ui/button";
import { mainPhoto } from "@/lib/photo";
import { rackBars } from "@/lib/shopDesk";
import type { ShopReservation, VendorCostume } from "@/lib/vendor";
import { addDays, fullDay, manilaToday, shortDay } from "@/lib/wearDate";
import { cn } from "@/lib/utils";

const DAYS = 14;
const ROWS_SHOWN = 8;

/** Every costume against the next two weeks, booked ones first. */
export function RackCalendar({ costumes, reservations }: { costumes: VendorCostume[]; reservations: ShopReservation[] }) {
  const [all, setAll] = useState(false);
  const today = manilaToday();
  const days = Array.from({ length: DAYS }, (_, index) => addDays(today, index));
  const rows = costumes
    .map((costume) => ({ costume, bars: rackBars(costume.id, reservations, DAYS, today) }))
    .filter(({ costume, bars }) => costume.status === "ACTIVE" || bars.length)
    .sort((a, b) => (a.bars[0]?.from ?? DAYS) - (b.bars[0]?.from ?? DAYS));
  const shown = all ? rows : rows.slice(0, ROWS_SHOWN);

  if (!rows.length) return null;

  return (
    <section aria-labelledby="rack-title">
      <h2 id="rack-title" className="m-0 pb-3.5 text-[32px]">
        On the rack, next two weeks
      </h2>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="min-w-[760px] lg:min-w-0">
          <div aria-hidden="true" className="grid grid-cols-[162px_minmax(0,1fr)] sm:grid-cols-[250px_minmax(0,1fr)]">
            <span />
            <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] text-center text-sm">
              {days.map((day, index) => {
                const [weekday, date] = shortDay(day).split(" ");
                return (
                  <span key={day} className={cn("rounded-t-[10px] py-1.5", index === 0 && "bg-gold")}>
                    {weekday[0]}
                    <strong className="block text-[17px]">{date}</strong>
                  </span>
                );
              })}
            </div>
          </div>
          <ul className="m-0 list-none p-0">
            {shown.map(({ costume, bars }) => (
              <li
                key={costume.id}
                className="grid min-h-[74px] grid-cols-[162px_minmax(0,1fr)] items-center border-t border-line sm:grid-cols-[250px_minmax(0,1fr)]"
              >
                <Link
                  href={`/vendor/inventory/${costume.id}`}
                  className="sticky left-0 z-10 grid grid-cols-[46px_minmax(0,1fr)] items-center gap-2 rounded-lg bg-white py-2 pr-2 text-[15px] -outline-offset-2 font-bold leading-tight no-underline hover:underline sm:gap-3 sm:pr-3 sm:text-base"
                >
                  <CostumePhoto photo={mainPhoto(costume)} alt="" className="rounded-lg" />
                  <span className="line-clamp-2 break-words">{costume.name}</span>
                </Link>
                <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-y-1.5 py-2">
                  {bars.length ? (
                    bars.map((bar) => (
                      <Link
                        key={bar.id}
                        href={`/vendor/reservations/${bar.id}`}
                        aria-label={`${bar.who}, ${fullDay(days[bar.from])} to ${fullDay(days[bar.from + bar.span - 1])}, ${bar.waiting ? "waiting" : "booked"}`}
                        style={{ gridColumn: `${bar.from + 1} / span ${bar.span}`, gridRow: bar.lane + 1 }}
                        className={cn(
                          "flex min-h-11 min-w-0 items-center overflow-hidden rounded-full px-3 text-sm font-bold no-underline -outline-offset-4 hover:underline",
                          bar.waiting ? "bg-cream text-ink" : "bg-ink text-white [--focus:#fff]"
                        )}
                      >
                        <span className="truncate">{bar.who}</span>
                      </Link>
                    ))
                  ) : (
                    <span className="sr-only">Nothing booked</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {rows.some((row) => row.bars.length) ? (
        <p className="m-0 mt-2.5 text-muted-foreground">Dark is booked. Cream is still waiting to be paid or approved.</p>
      ) : null}
      {rows.length > shown.length ? (
        <Button variant="secondary" className="mt-4" onClick={() => setAll(true)}>
          Show all {rows.length} costumes
        </Button>
      ) : null}
    </section>
  );
}
